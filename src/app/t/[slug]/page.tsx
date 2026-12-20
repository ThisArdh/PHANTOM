import { createClient } from "@supabase/supabase-js";
import Mark from "@/components/Mark";
import PublicStatus from "./PublicStatus";

function createAnonClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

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
        <Mark className="h-12 w-12" />
        <h1 className="mt-4 text-xl font-extrabold">Toilet tidak ditemukan</h1>
        <p className="mt-2 max-w-xs text-sm text-muted">
          Kode QR ini mungkin sudah tidak dipakai. Silakan sampaikan langsung ke marbot atau pengurus masjid.
        </p>
      </main>
    );
  }

  const inCalibration = Boolean(
    room.calibration_until && new Date(room.calibration_until) > new Date(),
  );

  return (
    <PublicStatus
      roomId={room.id}
      roomName={room.name}
      state={inCalibration ? "PEMELIHARAAN" : room.state}
    />
  );
}
