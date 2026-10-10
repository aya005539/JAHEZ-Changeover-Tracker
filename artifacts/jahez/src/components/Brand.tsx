export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <rect width="40" height="40" rx="11" fill="hsl(210 24% 13%)" />
      <path d="M20 7a13 13 0 1 1-12.6 16.3" fill="none" stroke="hsl(39 96% 54%)" strokeWidth="4" strokeLinecap="round" />
      <path d="M13 20.5l5 5 9-10" fill="none" stroke="hsl(40 40% 97%)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
