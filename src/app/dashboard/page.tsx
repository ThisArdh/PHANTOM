import { createClient } from "@/lib/supabase/server";
import { fetchDashboardData } from "@/lib/dashboardData";
import RoomGrid from "@/components/RoomGrid";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const [initial, { data: auth }] = await Promise.all([
    fetchDashboardData(supabase),
    supabase.auth.getUser(),
  ]);
  const meta = (auth.user?.user_metadata ?? {}) as { name?: string; full_name?: string };
  const userName = (meta.name ?? meta.full_name ?? "").trim() || "Pengurus";

  return <RoomGrid initial={initial} userName={userName} />;
}
