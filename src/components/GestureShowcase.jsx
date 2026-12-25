import { controls } from './GestureControls';
import React from 'react';
import {ArrowUpRight} from 'lucide-react';

export default function GestureShowcase({onSimulateGesture}){
  return <section className="block-pad" id="gestures">
    <h2>Four gestures. Full control.</h2>
    <p>Choose a gesture to try it in the playground.</p>
    <div className="poses">{controls.map(([id,Icon,name,action])=>
      <a href="#demo" key={id} onClick={()=>onSimulateGesture(id)}>
        <Icon/><strong>{name}</strong><span>{action} <ArrowUpRight size={16}/></span>
      </a>)}</div>
  </section>
}
