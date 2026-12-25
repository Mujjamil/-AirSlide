// MediaPipe normalizes x and z by image width, y by image height.
// Measure a pose in palm units so mirroring, roll and distance don't change the rules.
const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const length = v => Math.hypot(...v);
const distance = (a,b) => length(sub(a,b));
const unit = v => v.map(value => value / length(v));

export function classifyHand(landmarks, aspect = 4/3) {
  if (!Array.isArray(landmarks) || landmarks.length !== 21 ||
      !Number.isFinite(aspect) || aspect <= 0) return 'none';
  for (const point of landmarks) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
        !Number.isFinite(point.z ?? 0) || point.x < 0 || point.x > 1 ||
        point.y < 0 || point.y > 1) return 'none';
  }
  const p = landmarks.map(({x,y,z}) => [x,y/aspect,z ?? 0]);
  const palm = sub(p[9],p[0]);
  const across = sub(p[5],p[17]);
  const size = length(palm);
  const width = length(across);
  // Reject tiny or edge-on palms where the knuckles overlap in the image.
  const area = Math.abs(palm[0]*across[1]-palm[1]*across[0]);
  if (size < .055 || width < .38*size || width > 1.5*size ||
      area < .32*size*width) return 'none';

  const forward = unit(palm);
  const imageSize = Math.hypot(palm[0],palm[1]);
  const imageForward = [palm[0]/imageSize,palm[1]/imageSize,0];
  const side = unit(across.map((v,i) => v - forward[i]*dot(across,forward)));
  function finger(base) {
    const [knuckle,mid,end,tip] = p.slice(base,base+4);
    const bones = [distance(knuckle,mid),distance(mid,end),distance(end,tip)];
    const path = bones[0]+bones[1]+bones[2];
    if (Math.min(...bones) < .035*size || path < .35*size || path > 1.65*size) return '?';
    const reach = sub(tip,knuckle);
    const straightness = length(reach)/path;
    const advance = dot(sub(tip,mid),forward)/size;
    if (straightness > .85 && advance > .14 && dot(reach,forward) > .35*size) return '1';
    if (advance < -.045 && dot(reach,forward) < .25*size && straightness < .82) return '0';
    return '?'; // Partially bent or occluded fingers are not evidence of a fist.
  }

  const bases = [5,9,13,17];
  const fingers = bases.map(finger).join('');
  const thumb = sub(p[4],p[5]);
  const spread = dot(thumb,side)/width;
  const thumbOut = spread > .28 && dot(sub(p[4],p[2]),side) > .16*width;
  const tucked = spread < .22 && dot(thumb,forward) < .12*size;
  if (fingers === '1111' && spread > -.12) return 'next';
  // A resting thumb can sit beside the index knuckle or across the fingers.
  // Exclude a raised thumb and a sideways extension before scoring a fist.
  const resting = !thumbOut && spread < .42 && length(thumb) < .76*size &&
    dot(thumb,forward) < (spread < 0 ? .26 : .12)*size;
  if ((tucked || resting) && !fingers.includes('1')) {
    let curled = 0;
    let compact = 0;
    for (const [i, base] of bases.entries()) {
      if (fingers[i] === '0') {
        curled++;
        continue;
      }
      const tip = p[base+3];
      const reach = sub(tip,p[base]);
      const advance = dot(sub(tip,p[base+1]),forward)/size;
      // When the fingertips overlap, noisy depth can make a fist look
      // straight in 3D. Require a visible fold back toward the wrist in
      // the camera plane, with both distal joints behind the middle joint.
      const mid = p[base+1];
      const end = p[base+2];
      const projectedCurl = dot(sub(mid,tip),imageForward) > .095*imageSize &&
        dot(sub(mid,end),imageForward) > .02*imageSize &&
        dot(reach,imageForward) < .10*imageSize &&
        Math.hypot(reach[0],reach[1]) < .48*imageSize &&
        length(reach) < .85*size && distance(mid,p[base]) > .1*size;
      if (projectedCurl) {
        curled++;
        continue;
      }
      // A folded finger can project as a straight line pointing toward the wrist.
      if (advance < -.1 && dot(reach,forward) < -.12*size &&
          distance(tip,p[0]) < 1.03*size && length(reach) < .8*size) {
        curled++;
      } else if (advance < .065 && length(reach) < .30*size &&
                 distance(p[base+1],p[base]) > .10*size) {
        compact++;
      }
    }
    // Allow one uncertain fingertip only when it stays close to its knuckle.
    if (curled >= 3 && curled + compact === 4) return 'prev';
  }
  if (fingers === '1000' && tucked) return 'first';
  if (fingers === '0001' && thumbOut && distance(p[4],p[20]) > 1.35*width) return 'last';
  return 'none';
}
