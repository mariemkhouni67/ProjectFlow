import React from 'react';
import { IconCheckCircle, IconAlertCircle, IconX } from './Icons';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-5 right-5 z-[60] max-w-sm w-full animate-in fade-in slide-in-from-bottom-2">
      <div
        className={`flex items-start gap-3 p-4 rounded-xl border shadow-lg backdrop-blur-sm ${
          isError
            ? 'bg-red-50/95 border-red-200 text-red-800'
            : 'bg-white/95 border-emerald-200 text-slate-800'
        }`}
      >
        {isError ? (
          <IconAlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
        ) : (
          <IconCheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        )}
        <div className="flex-1 text-sm font-medium">{toast.message}</div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors"
          aria-label="Fermer la notification"
        >
          <IconX className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
