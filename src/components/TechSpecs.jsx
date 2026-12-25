import React from 'react';
export default function TechSpecs(){
  return <section className="block-pad split" id="specs">
    <h2>Tech specs</h2>
    <div>{[
      ['Hand tracking','MediaPipe tracks 21 points on your hand in the browser. Camera frames stay on your device.'],
      ['File support','PDF.js displays PDFs in your browser. PowerPoint files (.pptx) are sent to the configured conversion server.'],
      ['Keyboard controls','Use the arrow keys to navigate, Home and End to jump between the first and last slides, and Esc to exit.']
    ].map(([title,text])=><details key={title}><summary>{title}</summary><p>{text}</p></details>)}</div>
  </section>
}
