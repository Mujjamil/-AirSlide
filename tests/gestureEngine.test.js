import test from 'node:test';
import assert from 'node:assert/strict';
import { GestureEngine } from '../src/services/gestureEngine.js';

import { classifyHand } from '../src/services/handPose.js';

// Synthetic hand skeletons. Coordinates are in palm units before camera projection.
function hand(pose, { angle = 0, mirror = 1, scale = .15, aspect = 4/3, noise = 0, tilt = 0 } = {}) {
  const points = [[0,0],[-.32,.23],[-.54,.46]];
  if (pose === 'next' || pose === 'last') points.push([-.8,.58],[-1.07,.69]);
  else if (pose === 'thumb') points.push([-.6,.84],[-.63,1.16]);
  else points.push([-.25,.68],[.04,.8]);
  const open = {next:[0,1,2,3],first:[0],last:[3],peace:[0,1],pinky:[3]}[pose] || [];
  for (const [i,x] of [-.4,-.13,.14,.4].entries()) {
    const y = [.94,1,.95,.8][i];
    const len = [.83,.94,.85,.65][i];
    points.push([x,y]);
    if (open.includes(i)) {
      for (const t of [.45,.76,1]) points.push([x*(1+t*.32),y+len*t]);
    } else {
      points.push([x,y+.18,-.22],[x,y+.02,-.37],[x,y-.17,-.28]);
    }
  }
  return points.map(([x,y,z=0],i) => {
    const u = mirror*x*Math.cos(tilt)+z*Math.sin(tilt);
    const v = y + Math.sin(i*13)*noise;
    return {
      x:.5+scale*(u*Math.cos(angle)-v*Math.sin(angle)+Math.cos(i)*noise),
      y:.5-scale*aspect*(u*Math.sin(angle)+v*Math.cos(angle)),
      z:scale*(z*Math.cos(tilt)-mirror*x*Math.sin(tilt))
    };
  });
}

function session() {
  const commands = [];
  const engine = new GestureEngine({onGesture:g=>commands.push(g)});
  let now = 2000;
  function frames(pose, count, interval = 40) {
    for (let i=0;i<count;i++) {
      now += interval;
      const lm = pose && hand(pose,{noise:.012*Math.sin(i)});
      engine._processResults({multiHandLandmarks:lm ? [lm] : []},now);
    }
  }
  return {engine,commands,frames};
}

test('a tilted open hand is still next',()=>{
  assert.equal(session().engine._classify(hand('next',{angle:Math.PI})), 'next');
});
test('one frame must not trigger a command',()=>{
  const {frames,commands}=session();
  frames('next',1);
  assert.deepEqual(commands,[]);
});


test('four commands across both hands, camera shapes, scales, rotation, tilt and noise',()=>{
  for(const pose of ['next','prev','first','last'])
    for(const mirror of [-1,1])
      for(const angle of [0,.67,1.57,2.4,3.14,4.2,5.4])
        for(const tilt of [-.55,0,.55])
          for(const scale of [.07,.13,.19])
            for(const aspect of [1,4/3,16/9]) {
              const config={angle,mirror,scale,aspect,tilt,noise:.019};
              const lm=hand(pose,config);
              if(lm.some(p=>p.y<0 || p.y>1)) continue;
              assert.equal(classifyHand(lm,aspect),pose,JSON.stringify(config));
            }
});

test('ignore non-command poses and unreliable hands',()=>{
  for(const pose of ['peace','pinky','thumb']) assert.equal(classifyHand(hand(pose)),'none',pose);
  for(const invalid of [null,[],hand('prev').slice(1),hand('next',{scale:.03}),
    hand('prev',{tilt:1.5}),hand('next',{scale:.35}),hand('prev').fill({x:.5,y:.5})])
    assert.equal(classifyHand(invalid),'none');
  const partial=hand('prev');
  partial[8].y=partial[6].y;
  assert.equal(classifyHand(partial),'none');
  partial[8].y=NaN;
  assert.equal(classifyHand(partial),'none');
});

test('no repeats on a held hand, brief dropout or momentary wrong pose',()=>{
  const {frames,commands}=session();
  frames('next',70);
  frames(null,6);
  frames('next',40);
  frames('prev',3);
  frames('next',40);
  frames('peace',4);
  frames('next',40);
  assert.deepEqual(commands,['next']);
});

test('repeat after a deliberate neutral pose or withdrawing the hand',()=>{
  const {frames,commands}=session();
  frames('next',15);
  frames('peace',12);
  frames('next',15);
  frames(null,18);
  frames('next',15);
  assert.deepEqual(commands,['next','next','next']);
});

test('direct pose change respects cooldown, short jumps never fire',()=>{
  const {frames,commands}=session();
  frames('next',8);
  frames('prev',9);
  assert.deepEqual(commands,['next']);
  frames('prev',12);
  frames('first',10);
  frames('last',10);
  assert.deepEqual(commands,['next','prev']);
  frames('last',7);
  frames('first',30);
  assert.deepEqual(commands,['next','prev','last','first']);
});

test('hold time works at different frame rates and excludes stalled frames',()=>{
  for(const interval of [16,33,67,125,200]) {
    const {frames,commands}=session();
    frames('last',2,interval);
    frames('last',1,1000);
    assert.deepEqual(commands,[]);
    frames('last',Math.ceil(1000/interval),interval);
    assert.deepEqual(commands,['last']);
  }
});

test('stop resets candidate, display and latch',()=>{
  const {engine,frames,commands}=session();
  frames('prev',12);
  engine.stop();
  assert.equal(engine.getCurrentGesture(),'none');
  frames('prev',12);
  assert.deepEqual(commands,['prev','prev']);
});

test('an isolated uncertain frame does not cancel a hold or trigger an action',()=>{
  const {frames,commands}=session();
  frames('next',7);
  frames('peace',1);
  assert.deepEqual(commands,[]);
  frames('next',1);
  assert.deepEqual(commands,['next']);
});

test('camera startup can retry and stale callbacks cannot change tracking',async t=>{
  const callbacks=[];
  globalThis.window={
    Hands: class {
      setOptions(){}
      onResults(callback){callbacks.push(callback)}
      close(){}
    },
    Camera: class {
      async start(){if (callbacks.length === 1) throw new Error('Permission denied')}
      stop(){}
    }
  };
  t.after(()=>{delete globalThis.window});
  const events=[];
  const engine=new GestureEngine({videoElement:{videoWidth:640,videoHeight:480},onHandDetected:v=>events.push(v)});
  await assert.rejects(engine.start(),/Permission denied/);
  await engine.start();
  const result={multiHandLandmarks:[hand('next')]};
  callbacks[0](result);
  assert.deepEqual(events,[]);
  callbacks[1](result);
  assert.deepEqual(events,[true]);
  engine.stop();
  callbacks[1](result);
  assert.deepEqual(events,[true]);
});

test('closed fist with thumb resting along the index knuckle',()=>{
  const lm=hand('prev');
  lm[3]={x:.407,y:.355,z:-.025};
  lm[4]={x:.403,y:.32,z:-.041};
  assert.equal(classifyHand(lm),'prev');
});

test('fist with one foreshortened finger still works, two unclear fingers do not',()=>{
  for (const base of [5,9,13,17]) {
    const lm=hand('prev');
    function shorten(i) {
      lm[i+3]={...lm[i],y:lm[i].y-.03,z:-.024};
    }
    shorten(base);
    assert.equal(classifyHand(lm),'prev');
    shorten(base===5 ? 9 : 5);
    assert.equal(classifyHand(lm),'none');
  }
});

test('curled fingers pointing back down the palm can appear straight in projection',()=>{
  const lm=hand('prev');
  for(const i of [5,9,13,17]){
    lm[i+1]={...lm[i],y:lm[i].y+.018,z:-.021};
    lm[i+2]={...lm[i],y:lm[i].y+.056,z:-.028};
    lm[i+3]={...lm[i],y:lm[i].y+.091,z:-.027};
  }
  assert.equal(classifyHand(lm),'prev');
});

test('outstretched thumb alone and a partially raised index are not previous',()=>{
  const thumbOnly=hand('prev');
  thumbOnly.splice(1,4,...hand('last').slice(1,5));
  assert.equal(classifyHand(thumbOnly),'none');
  const raised=hand('prev');
  raised[8]={...raised[5],y:raised[5].y-.064,z:-.025};
  assert.equal(classifyHand(raised),'none');
});

test('a held fist with a shifting thumb sends one previous command',()=>{
  const {engine,commands}=session();
  for(let i=0;i<55;i++){
    const lm=hand('prev',{noise:.014*Math.sin(i)});
    if(i%4<2){
      lm[3]={x:.407,y:.355,z:-.025};
      lm[4]={x:.403,y:.32,z:-.041};
    }
    if(i%5===0) lm[20]={...lm[17],y:lm[17].y-.03,z:-.024};
    engine._processResults({multiHandLandmarks:[lm]},i*40);
  }
  assert.deepEqual(commands,['prev']);
});

test('fist survives recurring uncertain readings without repeating',()=>{
  const {frames,commands}=session();
  for(let i=0;i<10;i++){
    frames('prev',3);
    frames('peace',1);
  }
  assert.deepEqual(commands,['prev']);
});

test('fist survives an isolated missing frame at low fps',()=>{
  const {frames,commands}=session();
  frames('prev',2,66);
  frames(null,1,66);
  frames('prev',3,66);
  assert.deepEqual(commands,['prev']);
});

test('a deliberate quick reversal is accepted after the previous command',()=>{
  const {frames,commands}=session();
  frames('next',8);
  frames('prev',12);
  assert.deepEqual(commands,['next','prev']);
});

test('brief deliberate withdrawal enables a second fist',()=>{
  const {frames,commands}=session();
  frames('prev',12);
  frames(null,11);
  frames('prev',12);
  assert.deepEqual(commands,['prev','prev']);
});

test('alternating guesses cannot produce a command',()=>{
  for (const other of ['peace',null,'first','next']) {
    const {frames,commands}=session();
    for(let i=0;i<15;i++){
      frames('prev',2);
      frames(other,2);
    }
    assert.deepEqual(commands,[]);
  }
});

// Camera-facing fists can hide the tips behind the knuckles. Their projected
// position stays stable while MediaPipe's depth estimate varies.
function occludedFist() {
  const lm=hand('prev');
  for(const base of [5,9,13,17]){
    lm[base+1]={...lm[base],y:lm[base].y-.022,z:-.038};
    lm[base+2]={...lm[base],y:lm[base].y-.012,z:-.06};
    lm[base+3]={...lm[base],y:lm[base].y+.014,z:-.081};
  }
  return lm;
}

test('compact curled fingers remain recognizable with noisy depth',()=>{
  assert.equal(classifyHand(occludedFist()),'prev');
});

test('depth flicker during a closed fist still sends one previous command',()=>{
  const {frames,commands,engine}=session();
  const changes=[];
  engine.onGestureChange=g=>changes.push(g);
  for(let i=0;i<48;i++){
    const lm=i%3===0 ? hand('prev') : occludedFist();
    engine._processResults({multiHandLandmarks:[lm]},i*40);
  }
  assert.deepEqual(commands,['prev']);
  assert.deepEqual(changes,['prev']);
});

test('a raised finger or extended thumb still blocks a noisy fist',()=>{
  for(const [pose,index] of [['first',5],['pinky',17],['thumb',1],['last',1]]){
    const lm=occludedFist();
    lm.splice(index,4,...hand(pose).slice(index,index+4));
    assert.notEqual(classifyHand(lm),'prev');
  }
});

test('single-frame dropouts do not flicker the camera indicator or rearm a fist',()=>{
  const {engine,frames,commands}=session();
  const presence=[], latch=[];
  engine.onHandDetected=value=>presence.push(value);
  engine.onLatchChange=value=>latch.push(value);
  frames('prev',10);
  frames(null,1);
  frames('prev',12);
  assert.deepEqual(presence,[true]);
  assert.deepEqual(latch,['prev']);
  frames(null,12);
  assert.deepEqual(presence,[true,false]);
  assert.deepEqual(latch,['prev','none']);
  assert.deepEqual(commands,['prev']);
});
