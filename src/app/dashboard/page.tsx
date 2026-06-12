import { createClient } from "@/lib/supabase/server";
import { fetchDashboardData } from "@/lib/dashboardData";
import RoomGrid from "@/components/RoomGrid";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const initial = await fetchDashboardData(supabase);

  return <RoomGrid initial={initial} />;
}
