import React from 'react';

/**
 * Tactile, Blender-inspired volumetric 3D-shaded vector illustrations for
 * medicine categories, pharmacist avatars, and empty states.
 * Zero AI-generated photographs and zero extra WebGL overhead.
 */

export function CategoryIllustration({ category, className = 'w-14 h-14' }: { category: string; className?: string }) {
  const key = category.toLowerCase();

  if (key.includes('pain')) {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="painShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#114B38" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#114B38" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="painLeft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F99F88" />
            <stop offset="60%" stopColor="#F38A70" />
            <stop offset="100%" stopColor="#CC6046" />
          </linearGradient>
          <linearGradient id="painRight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#FDF2E4" />
            <stop offset="100%" stopColor="#E4CFBA" />
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="65" rx="24" ry="6" fill="url(#painShadow)" />
        <g transform="rotate(-26 40 40)">
          <rect x="12" y="27" width="56" height="26" rx="13" fill="url(#painRight)" />
          <path d="M25 27H40V53H25C17.82 53 12 47.18 12 40C12 32.82 17.82 27 25 27Z" fill="url(#painLeft)" />
          <rect x="19" y="31" width="15" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.45" />
          <rect x="44" y="31" width="14" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.75" />
        </g>
        <circle cx="61" cy="23" r="6" fill="#F8BC4A" />
        <circle cx="59.5" cy="21" r="2" fill="#FFF3CF" />
      </svg>
    );
  }

  if (key.includes('cold') || key.includes('cough')) {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="syrupBody" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1B664C" />
            <stop offset="35%" stopColor="#114B38" />
            <stop offset="100%" stopColor="#08281D" />
          </linearGradient>
          <linearGradient id="syrupCap" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDD173" />
            <stop offset="100%" stopColor="#DE971F" />
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="67" rx="22" ry="5.5" fill="#114B38" fillOpacity="0.18" />
        <rect x="26" y="25" width="28" height="39" rx="9" fill="url(#syrupBody)" />
        <rect x="33" y="18" width="14" height="10" rx="2" fill="#0B3527" />
        <rect x="30" y="11" width="20" height="9" rx="3" fill="url(#syrupCap)" />
        <rect x="29" y="36" width="22" height="16" rx="3" fill="#FDF2E4" />
        <path d="M40 40V48M36 44H44" stroke="#114B38" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="30" y="29" width="4" height="28" rx="2" fill="#FFFFFF" fillOpacity="0.2" />
        <circle cx="58" cy="24" r="5" fill="#8DBD42" />
        <circle cx="64" cy="34" r="3" fill="#8DBD42" fillOpacity="0.65" />
      </svg>
    );
  }

  if (key.includes('vitamin') || key.includes('supplement')) {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="vitJar" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFE196" />
            <stop offset="45%" stopColor="#F8BC4A" />
            <stop offset="100%" stopColor="#C98A16" />
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="67" rx="23" ry="5.5" fill="#114B38" fillOpacity="0.18" />
        <rect x="21" y="27" width="38" height="37" rx="10" fill="url(#vitJar)" />
        <rect x="25" y="15" width="30" height="14" rx="4" fill="#114B38" />
        <rect x="28" y="18" width="24" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.22" />
        <circle cx="40" cy="46" r="10" fill="#FFFFFF" fillOpacity="0.92" />
        <path d="M40 40V52M35 46L45 46" stroke="#114B38" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="25" y="33" width="5" height="24" rx="2.5" fill="#FFFFFF" fillOpacity="0.34" />
        <circle cx="60" cy="21" r="4.5" fill="#F38A70" />
      </svg>
    );
  }

  if (key.includes('digest')) {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="digDrop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B6DC6E" />
            <stop offset="55%" stopColor="#8DBD42" />
            <stop offset="100%" stopColor="#5C8522" />
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="66" rx="22" ry="5.5" fill="#114B38" fillOpacity="0.18" />
        <path d="M40 13C40 13 60 35 60 47C60 58.0457 51.0457 65 40 65C28.9543 65 20 58.0457 20 47C20 35 40 13 40 13Z" fill="url(#digDrop)" />
        <path d="M32 39C30 43 29 48 31 53" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.4" />
        <circle cx="43" cy="48" r="7" fill="#FDF2E4" />
        <path d="M40 48H46" stroke="#114B38" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="24" cy="24" r="4.5" fill="#F8BC4A" />
      </svg>
    );
  }

  if (key.includes('first aid')) {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="aidBox" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E6D5BF" />
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="66" rx="25" ry="5.5" fill="#114B38" fillOpacity="0.18" />
        <path d="M30 22C30 16.5 34.5 14 40 14C45.5 14 50 16.5 50 22" stroke="#114B38" strokeWidth="5" strokeLinecap="round" />
        <rect x="14" y="23" width="52" height="40" rx="10" fill="url(#aidBox)" stroke="#114B38" strokeOpacity="0.1" />
        <rect x="14" y="34" width="52" height="4" fill="#114B38" fillOpacity="0.12" />
        <rect x="36" y="39" width="8" height="18" rx="2.5" fill="#F38A70" />
        <rect x="31" y="44" width="18" height="8" rx="2.5" fill="#F38A70" />
        <rect x="20" y="27" width="14" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.9" />
      </svg>
    );
  }

  if (key.includes('personal')) {
    return (
      <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="carePump" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F99F88" />
            <stop offset="55%" stopColor="#F38A70" />
            <stop offset="100%" stopColor="#C95E45" />
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="67" rx="22" ry="5.5" fill="#114B38" fillOpacity="0.18" />
        <rect x="24" y="29" width="32" height="36" rx="12" fill="url(#carePump)" />
        <rect x="35" y="19" width="10" height="11" rx="2" fill="#FDF2E4" />
        <path d="M31 15H47C49.5 15 51 16.5 51 19H35V15H31Z" fill="#114B38" />
        <rect x="30" y="41" width="20" height="12" rx="4" fill="#FFFFFF" fillOpacity="0.88" />
        <circle cx="40" cy="47" r="3.2" fill="#8DBD42" />
        <rect x="28" y="34" width="4" height="24" rx="2" fill="#FFFFFF" fillOpacity="0.32" />
      </svg>
    );
  }

  // Healthcare essentials (thermometer + cross badge)
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="thermoBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DFECE6" />
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="66" rx="23" ry="5.5" fill="#114B38" fillOpacity="0.18" />
      <g transform="rotate(34 40 40)">
        <rect x="33" y="11" width="14" height="50" rx="7" fill="url(#thermoBody)" stroke="#114B38" strokeOpacity="0.12" />
        <rect x="37" y="26" width="6" height="24" rx="3" fill="#F38A70" />
        <circle cx="40" cy="52" r="9" fill="#114B38" />
        <circle cx="40" cy="52" r="5" fill="#F38A70" />
        <rect x="36" y="16" width="3" height="14" rx="1.5" fill="#FFFFFF" />
      </g>
      <circle cx="24" cy="24" r="9" fill="#8DBD42" />
      <path d="M24 20V28M20 24H28" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Friendly, non-photographic 3D-styled pharmacist portrait illustration */
export function PharmacistIllustration({ variant = 0, className = 'w-24 h-24' }: { variant?: number; className?: string }) {
  const isAlt = variant % 2 === 1;
  return (
    <svg viewBox="0 0 112 112" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`bgPh${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isAlt ? '#E9F2DA' : '#FDF2E4'} />
          <stop offset="100%" stopColor={isAlt ? '#D7E7BD' : '#F3DFC2'} />
        </linearGradient>
      </defs>
      <rect width="112" height="112" rx="22" fill={`url(#bgPh${variant})`} />
      {/* Shoulders / white lab coat */}
      <path d="M20 112C20 84 35 72 56 72C77 72 92 84 92 112Z" fill="#FFFFFF" />
      {/* Inner shirt */}
      <path d="M46 73L56 96L66 73Z" fill={isAlt ? '#8DBD42' : '#114B38'} />
      {/* Coat lapels */}
      <path d="M42 74L52 98L38 89Z" fill="#EDF3F0" />
      <path d="M70 74L60 98L74 89Z" fill="#EDF3F0" />
      {/* Pocket badge cross */}
      <rect x="68" y="88" width="12" height="12" rx="3" fill="#114B38" />
      <path d="M74 91V97M71 94H77" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      {/* Stethoscope curve */}
      <path d="M44 74C41 86 43 96 51 99" stroke="#114B38" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="52" cy="100" r="3.5" fill="#F8BC4A" />
      {/* Neck */}
      <rect x="49" y="59" width="14" height="16" rx="6" fill={isAlt ? '#C99672' : '#D9A782'} />
      {/* Head */}
      <circle cx="56" cy="45" r="19" fill={isAlt ? '#D6A47E' : '#E6B996'} />
      {/* Stylized hair */}
      {isAlt ? (
        <path d="M37 44C36 28 45 21 56 21C67 21 76 28 75 44C71 36 63 33 56 33C49 33 41 36 37 44Z" fill="#1E2D26" />
      ) : (
        <path d="M36 48C34 29 44 20 56 20C68 20 78 29 76 48C73 37 64 31 56 31C48 31 39 37 36 48Z" fill="#2A2622" />
      )}
      {/* Minimal serene eyes & warm smile */}
      <circle cx="49.5" cy="46" r="1.9" fill="#172B24" />
      <circle cx="62.5" cy="46" r="1.9" fill="#172B24" />
      <path d="M51 53.5C53 56 59 56 61 53.5" stroke="#8C5840" strokeWidth="2" strokeLinecap="round" />
      {/* Decorative accent dot */}
      <circle cx="92" cy="20" r="6" fill={isAlt ? '#F8BC4A' : '#F38A70'} />
    </svg>
  );
}

/** Friendly custom empty state illustration for medicine search */
export function EmptyMedicineIllustration({ className = 'w-28 h-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <ellipse cx="60" cy="96" rx="34" ry="8" fill="#114B38" fillOpacity="0.12" />
      <rect x="34" y="42" width="52" height="52" rx="14" fill="#FFFFFF" stroke="#114B38" strokeOpacity="0.14" strokeWidth="2" />
      <rect x="40" y="28" width="40" height="16" rx="5" fill="#114B38" />
      <rect x="43" y="54" width="34" height="26" rx="6" fill="#FDF2E4" />
      <circle cx="60" cy="67" r="8" stroke="#114B38" strokeWidth="2.5" />
      <path d="M66 73L72 79" stroke="#F38A70" strokeWidth="3" strokeLinecap="round" />
      <circle cx="92" cy="30" r="6" fill="#F8BC4A" />
      <circle cx="24" cy="44" r="4" fill="#8DBD42" />
    </svg>
  );
}
