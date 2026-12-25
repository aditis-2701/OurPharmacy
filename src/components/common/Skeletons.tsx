import { motion } from 'framer-motion';

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white border border-[#114B38]/10 rounded-2xl p-6 animate-pulse"
        >
          <div className="h-10 w-10 bg-[#114B38]/10 rounded-xl mb-4" />
          <div className="h-5 w-2/3 bg-[#114B38]/12 rounded mb-3" />
          <div className="h-3.5 w-full bg-[#114B38]/8 rounded mb-2" />
          <div className="h-3.5 w-3/4 bg-[#114B38]/8 rounded" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="bg-white border border-[#114B38]/10 rounded-2xl overflow-hidden animate-pulse">
      <div className="h-11 bg-[#FDF2E4] border-b border-[#114B38]/10" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-4 px-5 py-3.5 border-b border-[#114B38]/6 last:border-b-0"
        >
          <div className="h-4 w-1/3 bg-[#114B38]/10 rounded" />
          <div className="h-4 w-1/4 bg-[#114B38]/8 rounded" />
          <div className="h-4 w-1/6 bg-[#114B38]/8 rounded" />
          <div className="h-4 w-16 bg-[#114B38]/10 rounded ml-auto" />
        </div>
      ))}
    </div>
  );
}

/** Subtle animated 3D-styled pharmacy capsule loader (respects prefers-reduced-motion) */
export function PageLoader({ label = 'Loading live cloud data…' }: { label?: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center bg-[#FDF2E4]">
      <motion.div
        animate={{ rotate: [0, 12, -12, 0], y: [0, -6, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className="mb-5"
        aria-hidden="true"
      >
        <svg width="72" height="44" viewBox="0 0 72 44" fill="none">
          <defs>
            <linearGradient id="capForest" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E6B50" />
              <stop offset="55%" stopColor="#114B38" />
              <stop offset="100%" stopColor="#09291E" />
            </linearGradient>
            <linearGradient id="capCream" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#FDF2E4" />
              <stop offset="100%" stopColor="#E6D2B5" />
            </linearGradient>
          </defs>
          <rect x="4" y="6" width="64" height="32" rx="16" fill="url(#capCream)" stroke="#114B38" strokeOpacity="0.12" />
          <path d="M20 6H36V38H20C11.1634 38 4 30.8366 4 22C4 13.1634 11.1634 6 20 6Z" fill="url(#capForest)" />
          <rect x="12" y="11" width="18" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.34" />
          <rect x="40" y="11" width="16" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.72" />
        </svg>
      </motion.div>
      <p className="text-sm font-semibold text-[#114B38]">{label}</p>
      <p className="text-xs text-[#4A6058] mt-1">Connecting to Firebase cloud store</p>
    </div>
  );
}
