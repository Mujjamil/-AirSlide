import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import portrait from './presenter.webp';
import './index.css';

const root = document.getElementById('root');
const startup = document.getElementById('startup');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Startup() {
  useEffect(() => {
    if (!startup) return;
    const image = new Image();
    image.src = portrait;
    let active = true;
    let deadline;
    let minimum;
    const decoded = image.decode ? image.decode().catch(() => {}) : Promise.resolve();
    const fallback = new Promise(resolve => { deadline = setTimeout(resolve, 5000); });
    const intro = new Promise(resolve => {
      minimum = setTimeout(resolve, reducedMotion ? 0 : Math.max(0, 700 - performance.now()));
    });

    Promise.all([Promise.race([decoded, fallback]), intro]).then(() => {
      if (!active) return;
      clearTimeout(deadline);
      root.removeAttribute('inert');
      document.documentElement.classList.remove('starting');
      startup.classList.add('leaving');
      document.dispatchEvent(new Event('airslide:ready'));
      setTimeout(() => startup.remove(), reducedMotion ? 0 : 450);
    });
    return () => {
      active = false;
      clearTimeout(deadline);
      clearTimeout(minimum);
    };
  }, []);
  return <App />;
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Startup />
  </React.StrictMode>
);
