import React from 'react';
import { controls } from './GestureControls';

export default function GestureFlash({ trigger }) {
  const match = controls.find(([id]) => id === trigger?.gesture);
  if (!match) return null;
  const [, Icon, , action] = match;
  return (
    <div key={trigger.id} aria-hidden="true"
      className="fixed top-24 left-1/2 -translate-x-1/2 z-[200] pointer-events-none animate-flashPop">
      <div className="gesture-feedback"><Icon />{action}</div>
    </div>
  );
}
