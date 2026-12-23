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
    const timer = window.setTimeout(onClose, 2200);
    return () => window.clearTimeout(timer);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={onClose}
      className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-gradient-to-br from-[#0F7B32] via-[#128807] to-[#0284C7] text-white px-6 success-screen-enter"
    >
      {/* Subtle radial glow */}
      <div className="absolute w-80 h-80 rounded-full bg-white/15 blur-3xl pointer-events-none" />

      <div className="relative flex flex-col items-center text-center max-w-sm">
        {/* Expanding ring + Animated drawing checkmark */}
        <div className="relative flex items-center justify-center">
          <span className="absolute w-28 h-28 rounded-full border-2 border-white/50 success-ring-burst" />
          <div className="w-24 h-24 rounded-full bg-white shadow-2xl flex items-center justify-center success-badge-pop">
            <svg className="w-14 h-14" viewBox="0 0 52 52" fill="none" aria-hidden="true">
              <circle
                cx="26"
                cy="26"
                r="23"
                stroke="#0284C7"
                strokeWidth="3"
                strokeOpacity="0.22"
              />
              <path
                d="M15 27.5L22.5 35L37.5 18.5"
                stroke="#128807"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="success-check-draw"
              />
            </svg>
          </div>
        </div>

        <h2 className="mt-7 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white success-text-rise">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-2 text-sm text-white/90 leading-relaxed success-text-rise">
            {subtitle}
          </p>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          className="mt-8 min-h-[42px] px-6 py-2 rounded-2xl bg-white/20 hover:bg-white/30 border border-white/35 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm active:scale-95"
        >
          Done
        </button>
      </div>
    </div>
  );
}
