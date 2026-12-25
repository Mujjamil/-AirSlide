import ThemeToggle from './ThemeToggle';
import React, {useState} from 'react';
import {ArrowUpRight, Menu, X} from 'lucide-react';

export function Brand() {
  return <span className="brand">
    <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.8">
      <path d="M1 21h16L6 10M19 1v17L31 6M39 19H23l11 11M21 39V22L9 34"/>
    </svg>AirSlide
  </span>;
}

export default function Header({onLaunchPresentation,isPresentationOpen}) {
  const [open,setOpen] = useState(false);
  if (isPresentationOpen) return null;
  return <header className="mast">
    <a href="#top" onClick={()=>setOpen(false)}><Brand/></a>
    <nav id="navigation" className={open?'expanded':''} onClick={()=>setOpen(false)}>
      <a href="#gestures">Gestures</a>
      <a href="#architecture">How it works</a>
      <a href="#demo">Playground</a>
      <a href="#specs">Tech specs</a>
    </nav>
    <div className="mast-actions">
      <ThemeToggle />
      <button className="pill glass" onClick={()=>{setOpen(false); onLaunchPresentation()}}><span>Launch<span className="viewer-word"> viewer</span></span> <ArrowUpRight/></button>
    </div>
    <button className="menu" aria-label="Toggle navigation" aria-expanded={open} aria-controls="navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
  </header>;
}
