import React from 'react';

export default function HowItWorks(){
  return <section className="block-pad split" id="architecture">
    <h2>How it works</h2>
    <ol>{[
      ['Choose your slides','Drop a PDF or PowerPoint file into the playground, or start with the sample deck.'],
      ['Enable your camera','Allow camera access and hold one hand in view. Check the preview to see what AirSlide detects.'],
      ['Start presenting','Hold a gesture for half a second. To repeat it, lower your hand out of view for a moment, then raise it again.']
    ].map(([title,text],i)=><li key={title}><span>0{i+1}</span><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol>
  </section>
}
