import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchSettingsData } from "@/lib/settingsData";
import SettingsPanel from "@/components/SettingsPanel";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");

  const data = await fetchSettingsData(supabase);
  return <SettingsPanel data={data} />;
}
