/** Tanda PHANTOM: tetes air di dalam kubah, di atas ubin iris. */
export default function Mark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="phantom-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c7cff" />
          <stop offset="1" stopColor="#4342d9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill="url(#phantom-mark)" />
      <path d="M8.5 24v-7.5a7.5 7.5 0 0 1 15 0V24z" fill="#fff" fillOpacity=".95" />
      <path d="M16 12.4c-2 2.7-3 4.3-3 5.7a3 3 0 0 0 6 0c0-1.4-1-3-3-5.7z" fill="#5b5bf6" />
    </svg>
  );
}
