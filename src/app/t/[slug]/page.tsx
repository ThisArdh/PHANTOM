import { createClient } from "@supabase/supabase-js";
import Mark from "@/components/Mark";
import ReportButton from "./ReportButton";

function createAnonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

// Teks untuk jamaah — dari sudut pandang orang yang berdiri di depan pintu toilet.
const PUBLIC_STATE: Record<string, { title: string; body: string; bg: string; fg: string }> = {
  BERSIH: {
    title: "Toilet bersih",
    body: "Silakan digunakan. Bila menemukan yang kotor, laporkan di bawah.",
    bg: "bg-jade",
    fg: "text-white",
  },
  PERLU_DIBERSIHKAN: {
    title: "Perlu dibersihkan",
    body: "Sensor mendeteksi toilet ini perlu dibersihkan. Marbot akan segera diberi tahu.",
    bg: "bg-saffron",
    fg: "text-white",
  },
  MENUNGGU_KONFIRMASI: {
    title: "Sedang dibersihkan",
    body: "Marbot sudah diberi tahu dan sedang menanganinya. Terima kasih atas kesabarannya.",
    bg: "bg-saffron",
    fg: "text-white",
  },
  VERIFIKASI: {
    title: "Baru dibersihkan",
    body: "Toilet baru saja dibersihkan. Sensor sedang memastikan udaranya sudah segar.",
    bg: "bg-water",
    fg: "text-white",
  },
};

const MAINTENANCE = {
  title: "Dalam pemeliharaan",
  body: "Sensor toilet ini sedang dikalibrasi. Laporan sementara tidak dibuka.",
  bg: "bg-ink",
  fg: "text-white",
};

const CAN_REPORT = new Set(["BERSIH", "PERLU_DIBERSIHKAN"]);

export const dynamic = "force-dynamic";

export default async function PublicRoomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = createAnonClient();
  const { data: room } = await supabase
    .from("rooms")
    .select("id, name, state, calibration_until")
    .eq("slug", slug)
    .maybeSingle();

  if (!room) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <Mark className="h-10 w-10" />
        <h1 className="mt-4 text-xl font-bold">Toilet tidak ditemukan</h1>
        <p className="mt-2 max-w-xs text-sm text-muted">
          Kode QR ini mungkin sudah tidak dipakai. Silakan sampaikan langsung ke marbot atau pengurus
          masjid.
        </p>
      </main>
    );
  }

  const inCalibration = room.calibration_until && new Date(room.calibration_until) > new Date();
  const view = inCalibration ? MAINTENANCE : (PUBLIC_STATE[room.state] ?? PUBLIC_STATE.BERSIH);

  return (
    <main className="flex min-h-screen flex-col">
      <section className={`${view.bg} ${view.fg} px-6 pb-10 pt-8`}>
        <div className="mx-auto max-w-md">
          <p className="text-sm font-medium opacity-80">{room.name}</p>
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight">{view.title}</h1>
          <p className="mt-3 text-base opacity-90">{view.body}</p>
        </div>
      </section>

      <section className="flex-1 px-6 py-8">
        <div className="mx-auto max-w-md">
          {!inCalibration && (
            <ReportButton roomId={room.id} canReport={CAN_REPORT.has(room.state)} />
          )}
          <div className="mt-10 flex items-center gap-2 text-sm text-faint">
            <Mark className="h-5 w-5" />
            <span>Dipantau oleh PHANTOM untuk menjaga kebersihan masjid.</span>
          </div>
        </div>
      </section>
    </main>
  );
}
