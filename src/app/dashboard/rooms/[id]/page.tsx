import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchRoomDetail, type Range } from "@/lib/roomDetailData";
import RoomDetail from "@/components/RoomDetail";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ range?: string }>;
}

export default async function RoomDetailPage({ params, searchParams }: Props) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const { range: rawRange } = await searchParams;
  const range: Range = rawRange === "7d" || rawRange === "30d" ? rawRange : "24h";

  const data = await fetchRoomDetail(supabase, id, range);
  if (!data) notFound();

  return <RoomDetail data={data} />;
}
