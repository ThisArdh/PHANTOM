import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DeviceList from "@/components/DeviceList";
import { fetchDeviceData } from "@/lib/deviceData";

export const dynamic = "force-dynamic";

export default async function DevicesPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");

  const devices = await fetchDeviceData(supabase);
  return <DeviceList initial={devices} />;
}
