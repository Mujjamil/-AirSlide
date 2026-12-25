import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ScanLine } from 'lucide-react';
import { controls } from './GestureControls';
import './camera.css';

export function TrackingStatus({ handDetected, currentGesture, latchedGesture }) {
  const match = handDetected && controls.find(([id]) => id === currentGesture);
  const Icon = match ? match[1] : ScanLine;
  const repeat = match && latchedGesture === currentGesture;
  const label = repeat ? 'Lower hand to repeat'
    : match ? match[2]
    : handDetected ? 'Hold gesture steady' : 'Show your hand';
  return (
    <span className="tracking-status" role="status">
      <Icon />
      {label}
    </span>
  );
}

export default function CameraWidget({ setCameraMount, camVisible, currentGesture, latchedGesture, handDetected, isCameraRunning }) {
  const [compact, setCompact] = useState(false);
  const [guide, setGuide] = useState(true);

  return (
    <aside className="camera-panel" aria-label="Gesture camera" hidden={!camVisible || !isCameraRunning}>
      <button className="camera-summary" hidden={!compact} onClick={() => setCompact(false)}
        aria-label="Expand camera">
        <TrackingStatus {...{ handDetected, currentGesture, latchedGesture }} />
        <ChevronUp />
      </button>
      <div hidden={compact}>
        <div className="camera-window">
          <div ref={setCameraMount} className="absolute inset-0" />
          <button className="camera-fold" aria-label="Minimize camera" onClick={() => setCompact(true)}>
            <ChevronDown />
          </button>
          <TrackingStatus {...{ handDetected, currentGesture, latchedGesture }} />
        </div>
        <button className="guide-toggle" aria-expanded={guide} aria-controls="gesture-list"
          onClick={() => setGuide(!guide)}>
          Gesture guide {guide ? <ChevronUp /> : <ChevronDown />}
        </button>
        <ul id="gesture-list" hidden={!guide}>
          {controls.map(([id, Icon, name, action]) => (
            <li key={id} aria-current={handDetected && currentGesture === id}>
              <Icon /><span>{name}</span><span>{action.replace(' slide', '')}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
