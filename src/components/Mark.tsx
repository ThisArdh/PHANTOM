/** Tanda PHANTOM: tetes air di dalam kubah, di atas ubin iris.
 *  Tanpa <linearGradient> ber-id: id ganda (logo muncul di beberapa tempat,
 *  sebagian tersembunyi) membuat gradien gagal tampil di browser. */
export default function Mark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="#5b5bf6" />
      <path d="M0 10A10 10 0 0 1 10 0h12a10 10 0 0 1 10 10v2C22 6 10 6 0 16z" fill="#fff" fillOpacity=".14" />
      <path d="M8.5 24v-7.5a7.5 7.5 0 0 1 15 0V24z" fill="#fff" fillOpacity=".95" />
      <path d="M16 12.4c-2 2.7-3 4.3-3 5.7a3 3 0 0 0 6 0c0-1.4-1-3-3-5.7z" fill="#5b5bf6" />
    </svg>
  );
}
