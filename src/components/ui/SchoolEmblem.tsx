import React from 'react';
import kvsEmblemImg from '../../assets/images/kvs_emblem.jpg';

/**
 * Renders the Kendriya Vidyalaya school emblem following the KVS Graphic Identity Manual:
 * - Strictly on a clean solid pure-white (#FFFFFF) surface
 * - Zero gradients, shadows, filters, or colour alterations
 * - Bundled locally so it renders reliably offline in the Android APK
 */
export function SchoolEmblem({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass =
    size === 'sm'
      ? 'h-10 w-10 p-1'
      : size === 'lg'
        ? 'h-20 w-20 p-2'
        : 'h-12 w-12 p-1.5';

  return (
    <div
      className={`${sizeClass} rounded-xl bg-white border border-[#D7B56D]/60 flex items-center justify-center shrink-0 overflow-hidden`}
    >
      <img
        src={kvsEmblemImg}
        alt="Kendriya Vidyalaya Sangathan Emblem"
        className="h-full w-full object-contain"
      />
    </div>
  );
}
