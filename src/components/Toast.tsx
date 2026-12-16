import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useDb } from '../store/dbStore';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useDb();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0 print:hidden">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto relative overflow-hidden flex items-center gap-3 px-4 py-3 rounded-xl bg-[#1C2232]/95 backdrop-blur-md border border-white/12 shadow-2xl text-sm text-zinc-100 animate-modal-pop"
        >
          {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {t.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
          {t.type === 'info' && <Info className="w-4 h-4 text-[#FF6B00] shrink-0" />}
          <span className="flex-1 text-[13px]">{t.message}</span>
          <button
            onClick={() => dismissToast(t.id)}
            className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <span
            className={`absolute bottom-0 left-0 right-0 h-[2px] animate-toast-countdown ${
              t.type === 'error'
                ? 'bg-rose-400'
                : t.type === 'info'
                  ? 'bg-[#FF6B00]'
                  : 'bg-emerald-400'
            }`}
          />
        </div>
      ))}
    </div>
  );
};
