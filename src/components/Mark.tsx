/** Tanda PHANTOM: tetes air di dalam kubah sederhana. */
export default function Mark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#18735c" />
      <path d="M8 24v-8a8 8 0 0 1 16 0v8z" fill="#dcefe7" />
      <path d="M16 12c-2.2 3-3.3 4.8-3.3 6.3a3.3 3.3 0 0 0 6.6 0c0-1.5-1.1-3.3-3.3-6.3z" fill="#18735c" />
    </svg>
  );
}
