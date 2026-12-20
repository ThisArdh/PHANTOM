import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import QrPrint from "@/components/QrPrint";

export const dynamic = "force-dynamic";

export default async function QrPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const { data: room } = await supabase
    .from("rooms")
    .select("id, name, slug")
    .eq("id", id)
    .maybeSingle();

  if (!room) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-muted">Ruangan tidak ditemukan.</p>
      </main>
    );
  }

  const headersList = await headers();
  const host = headersList.get("host") ?? "localhost:3000";
  const protocol =
    headersList.get("x-forwarded-proto")?.split(",")[0].trim() ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const url = `${protocol}://${host}/t/${room.slug}`;

  return <QrPrint url={url} roomName={room.name} roomId={room.id} />;
}
