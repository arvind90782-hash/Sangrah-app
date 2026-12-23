import React, { useEffect, useState } from 'react';
import { SchoolEmblem } from './ui/SchoolEmblem';

export function SplashReveal({ onComplete }: { onComplete: () => void }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 2300);
    const doneTimer = window.setTimeout(() => onComplete(), 2750);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-[#603132] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-450 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="kvs-tricolour-rule fixed top-0 inset-x-0" />

      {/* Warm golden radial glow */}
      <div className="absolute w-80 h-80 rounded-full bg-[#D7B56D]/20 blur-3xl kvs-glow-breathe pointer-events-none" />

      <div className="relative flex flex-col items-center px-6">
        {/* Expanding concentric rings — smooth Spotify-style portal reveal */}
        <div className="relative flex items-center justify-center">
          <span className="absolute w-28 h-28 rounded-full border-2 border-[#D7B56D]/60 kvs-ring-expand" />
          <span className="absolute w-28 h-28 rounded-full border border-[#FF9939]/50 kvs-ring-expand-delay" />
          <span className="absolute w-28 h-28 rounded-full border border-white/30 kvs-ring-expand-late" />
          <div className="relative z-10 kvs-logo-pop rounded-full p-1.5 bg-white/12 shadow-2xl">
            <SchoolEmblem size="lg" />
          </div>
        </div>

        <div className="mt-7 text-center kvs-title-rise">
          <p className="font-devanagari text-3xl sm:text-4xl font-bold tracking-tight text-white">
            संग्रह
          </p>
          <p className="mt-1.5 font-devanagari text-sm sm:text-base font-semibold text-[#D7B56D]">
            क्लास का काम, संग्रह के नाम!
          </p>
          <p className="mt-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#F5EAE6]/80">
            KV New Cantt · Class 5E
          </p>
        </div>

        {/* Subtle golden reveal progress bar */}
        <div className="mt-8 w-36 h-1 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full bg-[#D7B56D] rounded-full kvs-progress-fill" />
        </div>
      </div>
    </div>
  );
}
