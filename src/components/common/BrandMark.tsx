export function BrandMark({
  className = 'w-7 h-7',
  color = '#114B38',
  accent = '#8DBD42',
}: {
  className?: string;
  color?: string;
  accent?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill={color} />
      <path
        d="M18 8.5C13.5 8.5 10.5 11.5 10.5 16C10.5 22 18 27.5 18 27.5C18 27.5 25.5 22 25.5 16C25.5 11.5 22.5 8.5 18 8.5Z"
        fill={accent}
        fillOpacity="0.22"
      />
      <rect x="16" y="10.5" width="4" height="15" rx="1.5" fill="#FFFFFF" />
      <rect x="10.5" y="16" width="15" height="4" rx="1.5" fill="#FFFFFF" />
      <circle cx="18" cy="18" r="1.8" fill={accent} />
    </svg>
  );
}
