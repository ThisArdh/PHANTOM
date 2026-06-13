import { createClient } from "@supabase/supabase-js";
import ReportButton from "./ReportButton";

function createAnonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

const STATE_LABEL: Record<string, string> = {
  BERSIH: "Bersih",
  PERLU_DIBERSIHKAN: "Perlu dibersihkan",
  MENUNGGU_KONFIRMASI: "Sedang dibersihkan",
  VERIFIKASI: "Sedang diverifikasi",
};

const STATE_STYLE: Record<string, string> = {
  BERSIH: "bg-emerald-100 text-emerald-700",
  PERLU_DIBERSIHKAN: "bg-red-100 text-red-700",
  MENUNGGU_KONFIRMASI: "bg-amber-100 text-amber-700",
  VERIFIKASI: "bg-sky-100 text-sky-700",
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
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-slate-500">Ruangan tidak ditemukan.</p>
      </main>
    );
  }

  const inCalibration = room.calibration_until && new Date(room.calibration_until) > new Date();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-md">
        <p className="mb-1 text-center text-xs font-medium uppercase tracking-wider text-slate-400">
          Pantau Toilet Masjid
        </p>
        <h1 className="mb-6 text-center text-2xl font-bold">{room.name}</h1>

        <div className="mb-8 flex justify-center">
          {inCalibration ? (
            <span className="rounded-full bg-violet-100 px-5 py-2 text-sm font-semibold text-violet-700">
              Dalam Pemeliharaan
            </span>
          ) : (
            <span
              className={`rounded-full px-5 py-2 text-sm font-semibold ${
                STATE_STYLE[room.state] ?? "bg-slate-100 text-slate-600"
              }`}
            >
              {STATE_LABEL[room.state] ?? room.state}
            </span>
          )}
        </div>

        {!inCalibration && (
          <ReportButton
            roomId={room.id}
            canReport={CAN_REPORT.has(room.state)}
          />
        )}
      </div>
    </main>
  );
}
