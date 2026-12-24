import React, { useEffect } from 'react';

export function SuccessCelebrationModal({
  open,
  title,
  subtitle,
  onClose,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(onClose, 2000);
    return () => window.clearTimeout(timer);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={onClose}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-[#00A859] text-white px-6 success-screen-enter"
    >
      <div className="relative flex flex-col items-center text-center max-w-xs">
        {/* Expanding white ripples + Pure white circle with crisp green tick */}
        <div className="relative flex items-center justify-center">
          <span className="absolute w-28 h-28 rounded-full border-2 border-white/60 success-ring-burst" />
          <span className="absolute w-28 h-28 rounded-full border border-white/35 success-ring-burst" style={{ animationDelay: '220ms' }} />
          <div className="w-24 h-24 rounded-full bg-white shadow-2xl flex items-center justify-center success-badge-pop">
            <svg className="w-14 h-14" viewBox="0 0 52 52" fill="none" aria-hidden="true">
              <path
                d="M14 27.5L22 35.5L38 17.5"
                stroke="#00A859"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="success-check-draw"
              />
            </svg>
          </div>
        </div>

        <h2 className="mt-7 font-display text-2xl font-bold tracking-tight text-white success-text-rise">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-2 text-xs sm:text-sm text-white/95 leading-relaxed success-text-rise">
            {subtitle}
          </p>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          className="mt-7 min-h-[40px] px-7 py-2 rounded-2xl bg-white text-[#00A859] text-xs font-bold uppercase tracking-wider shadow-md active:scale-95"
        >
          Done
        </button>
      </div>
    </div>
  );
}
