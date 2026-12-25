import React, { useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle() {
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === 'light');
  const label = light ? 'Switch to dark mode' : 'Switch to light mode';

  function toggle() {
    const theme = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    setLight(!light);
    try {
      localStorage.setItem('airslide-theme', theme);
    } catch {
      // The current page can still switch themes when storage is disabled.
    }
  }

  return (
    <button type="button" className="theme-toggle glass" aria-label={label} title={label} onClick={toggle}>
      {light ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
    </button>
  );
}
