import React, { useEffect, useState } from 'react';
import { SchoolEmblem } from './ui/SchoolEmblem';

export function SplashReveal({ onComplete }: { onComplete: () => void }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 920);
    const doneTimer = window.setTimeout(() => onComplete(), 1240);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-[#603132] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="kvs-tricolour-rule fixed top-0 inset-x-0" />

      {/* Warm golden radial glow */}
      <div className="absolute w-72 h-72 rounded-full bg-[#D7B56D]/20 blur-3xl kvs-glow-pulse pointer-events-none" />

      <div className="relative flex flex-col items-center">
        {/* Expanding concentric rings like a Spotify-style portal reveal */}
        <div className="relative flex items-center justify-center">
          <span className="absolute w-28 h-28 rounded-full border-2 border-[#D7B56D]/55 kvs-ring-expand" />
          <span className="absolute w-28 h-28 rounded-full border border-[#FF9939]/45 kvs-ring-expand-delay" />
          <div className="relative z-10 kvs-logo-pop rounded-full p-1 bg-white/10 shadow-2xl">
            <SchoolEmblem size="lg" />
          </div>
        </div>

        <div className="mt-6 text-center kvs-title-rise">
          <p className="font-devanagari text-3xl font-bold tracking-tight text-white">
            संग्रह
          </p>
          <p className="mt-1 font-devanagari text-sm font-semibold text-[#D7B56D]">
            क्लास का काम, संग्रह के नाम!
          </p>
          <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-[#F5EAE6]/75">
            KV New Cantt · Class 5E
          </p>
        </div>
      </div>
    </div>
  );
}
