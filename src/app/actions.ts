"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function authedClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Sesi berakhir — silakan login ulang.");
  return supabase;
}

export async function upsertSetting(key: string, value: string) {
  const trimmed = value.trim();
  if (!key || trimmed === "") throw new Error("Nilai pengaturan tidak boleh kosong.");
  const supabase = await authedClient();
  const { error } = await supabase
    .from("settings")
    .upsert({ key, value: trimmed, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw new Error(`Gagal menyimpan pengaturan: ${error.message}`);
  revalidatePath("/dashboard/settings");
}

export async function addRecipient(formData: FormData) {
  const chat_id = String(formData.get("chat_id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const role = formData.get("role") === "pengurus" ? "pengurus" : "marbot";
  // chat_id Telegram: bilangan bulat (grup bernilai negatif)
  if (!/^-?\d+$/.test(chat_id) || !name) return;
  const supabase = await authedClient();
  const { error } = await supabase.from("recipients").insert({ chat_id, name, role, active: true });
  if (error) throw new Error(`Gagal menambah penerima: ${error.message}`);
  revalidatePath("/dashboard/settings");
}

export async function toggleRecipient(id: string, active: boolean) {
  const supabase = await authedClient();
  const { error } = await supabase.from("recipients").update({ active }).eq("id", id);
  if (error) throw new Error(`Gagal mengubah penerima: ${error.message}`);
  revalidatePath("/dashboard/settings");
}

export async function deleteRecipient(id: string) {
  const supabase = await authedClient();
  const { error } = await supabase.from("recipients").delete().eq("id", id);
  if (error) throw new Error(`Gagal menghapus penerima: ${error.message}`);
  revalidatePath("/dashboard/settings");
}
