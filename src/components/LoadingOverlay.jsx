import React from 'react';

export default function LoadingOverlay({ isVisible, message = 'Loading…' }) {
  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="loading-overlay fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-4 bg-[#081627]/90 backdrop-blur-md transition-opacity duration-300 select-none"
    >
      <div className="relative">
        <div className="w-10 h-10 rounded-full border border-white/10 border-t-[#acd5ff] animate-spin" />
        <div className="absolute inset-0 rounded-full blur-md bg-[#acd5ff]/20 pointer-events-none" />
      </div>
      <div className=" text-xs text-zinc-300  ">
        {message}
      </div>
    </div>
  );
}
