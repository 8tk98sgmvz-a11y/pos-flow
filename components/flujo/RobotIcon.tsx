export function RobotIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="5" y="8" width="14" height="11" rx="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 8V5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="4.2" r="1.15" fill="currentColor" />
      <circle cx="9.2" cy="13" r="1.15" fill="currentColor" />
      <circle cx="14.8" cy="13" r="1.15" fill="currentColor" />
      <path d="M9.4 16.4h5.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M5 12.2H3.6M20.4 12.2H19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
