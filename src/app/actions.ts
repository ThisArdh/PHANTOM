"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function upsertSetting(key: string, value: string) {
  const supabase = await createClient();
  await supabase.from("settings").upsert({ key, value }, { onConflict: "key" });
  revalidatePath("/dashboard/settings");
}

export async function addRecipient(formData: FormData) {
  const supabase = await createClient();
  const chat_id = String(formData.get("chat_id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const role = formData.get("role") === "pengurus" ? "pengurus" : "marbot";
  if (!chat_id || !name) return;
  await supabase.from("recipients").insert({ chat_id, name, role, active: true });
  revalidatePath("/dashboard/settings");
}

export async function toggleRecipient(id: string, active: boolean) {
  const supabase = await createClient();
  await supabase.from("recipients").update({ active }).eq("id", id);
  revalidatePath("/dashboard/settings");
}

export async function deleteRecipient(id: string) {
  const supabase = await createClient();
  await supabase.from("recipients").delete().eq("id", id);
  revalidatePath("/dashboard/settings");
}
