import React, {useEffect, useState} from 'react';
import {ArrowDown,ArrowUpRight,Play} from 'lucide-react';

const features = [
  ['Present with','a gesture.','Control your slides with simple hand gestures. All you need is your webcam.'],
  ['Move at','your pace.','Open your palm to move forward. Make a fist to go back one slide.'],
  ['Your camera,','your privacy.','AirSlide reads your gestures in the browser. Your camera feed stays on your device.']
];

export default function Hero({onLaunchPresentation,onScrollToDemo}) {
  const [rotation, setRotation] = useState(0);
  const index = rotation % features.length;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer;
    const begin = () => {
      timer = window.setInterval(() => {
        setRotation(current => current + 1);
      }, 4000);
    };
    if (document.documentElement.classList.contains('starting')) {
      document.addEventListener('airslide:ready', begin, { once: true });
    } else begin();
    return () => {
      document.removeEventListener('airslide:ready', begin);
      window.clearInterval(timer);
    };
  }, []);

  return <section className="cover" aria-label="AirSlide overview">
    <div className="portrait" aria-hidden="true">
      <svg viewBox="0 0 1672 941" fill="none" stroke="white">
        <path d="M775 530L831 541 911 557 945 650 877 710 817 625Z M831 541L817 625 945 650M877 710L831 541" opacity=".32"/>
        {[[775,530],[831,541],[911,557],[945,650],[877,710],[817,625]].map(([x,y])=>
          <g key={x}><circle cx={x} cy={y} r="4" fill="white"/><circle cx={x} cy={y} r="11" opacity=".4"/></g>)}
      </svg>
    </div>
    <div className="intro">
      <div className={rotation === 0 ? 'feature-stack first-view' : 'feature-stack'}>
        {features.map(([first, second, copy], i) => (
          <div key={first} aria-hidden={i !== index} className="feature-copy">
            <h1>{first}<br/>{second}</h1>
            <p>{copy}</p>
          </div>
        ))}
      </div>
      <div className="actions">
        <button className="pill solid" onClick={onScrollToDemo}>Get started <ArrowUpRight/></button>
        <button className="pill glass" onClick={onLaunchPresentation}><Play size={15} fill="currentColor"/>Try demo</button>
      </div>
    </div>
    <div className="baseline !justify-end">
      <a href="#gestures">Scroll to explore <ArrowDown size={17}/></a>
    </div>
  </section>;
}
