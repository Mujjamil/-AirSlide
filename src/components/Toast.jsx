import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function Toast({ toast }) {
  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />,
    error: <AlertCircle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />,
    info: <Info className="w-3.5 h-3.5 text-[#acd5ff] flex-shrink-0" />,
  };

  const borders = {
    success: 'border-emerald-500/30 text-emerald-200',
    error: 'border-rose-500/30 text-rose-200',
    info: 'border-white/15 text-zinc-200',
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[999] pointer-events-none transition-all duration-300 ease-out select-none"
    >
      <div
        className={`toast-content flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#081627]/90 backdrop-blur-xl border shadow-2xl text-xs    ${
          borders[toast.type] || borders.info
        }`}
      >
        {icons[toast.type] || icons.info}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
