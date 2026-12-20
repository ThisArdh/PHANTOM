// Format tampilan bersama: jam HH.MM ala Indonesia, waktu relatif singkat.

export function hhmm(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function dayHhmm(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const yest = new Date(today);
  yest.setDate(today.getDate() - 1);
  if (sameDay) return `hari ini ${hhmm(iso)}`;
  if (d.toDateString() === yest.toDateString()) return `kemarin ${hhmm(iso)}`;
  return `${d.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} ${hhmm(iso)}`;
}

/** "baru saja", "12 menit lalu", "3 jam lalu", "2 hari lalu". */
export function ago(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "belum pernah";
  const min = Math.round((now - new Date(iso).getTime()) / 60000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} menit lalu`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} jam lalu`;
  return `${Math.round(h / 24)} hari lalu`;
}
