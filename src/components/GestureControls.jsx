import React from 'react';
import { Hand, Pointer } from 'lucide-react';

function Shaka() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 13 4 10a1.7 1.7 0 0 0-2 2.7l6 7A6 6 0 0 0 12 21h2a6 6 0 0 0 5.8-4.5L22 5a1.55 1.55 0 0 0-3-.7L16 12v-2a1.5 1.5 0 0 0-3 0v2-3a1.5 1.5 0 0 0-3 0v3-2a1.5 1.5 0 0 0-3 0v2"/>
  </svg>;
}

function Fist(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
    <path d="M5 13V7a2 2 0 0 1 4 0v3-5a2 2 0 0 1 4 0v5-4a2 2 0 0 1 4 0v5-3a2 2 0 0 1 4 0v6a8 8 0 0 1-8 8h-1c-4 0-6-2-8-5l-2-4a2 2 0 0 1 3-2l3 3h4"/>
  </svg>
}
export const controls = [
  ['next', Hand, 'Open palm', 'Next slide'],
  ['prev', Fist, 'Closed fist', 'Previous slide'],
  ['first', Pointer, 'Index finger', 'First slide'],
  ['last', Shaka, 'Thumb and pinky', 'Last slide']
];
