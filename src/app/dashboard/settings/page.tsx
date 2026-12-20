import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchSettingsData } from "@/lib/settingsData";
import SettingsPanel from "@/components/SettingsPanel";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const data = await fetchSettingsData(supabase);
  return <SettingsPanel data={data} />;
}
