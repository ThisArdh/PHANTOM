import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { hashVisitor, isRoomCoolingDown, isVisitorCoolingDown } from "@/lib/reportLogic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function escMd(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, "\\$&");
}

async function notifyTelegram(token: string, roomName: string) {
  const supabase = createServiceClient();
  const { data: recipients } = await supabase
    .from("recipients")
    .select("chat_id")
    .eq("active", true)
    .eq("role", "marbot");

  const text =
    `📢 *Laporan Kotor dari Jamaah*\n\nRuangan: ${escMd(roomName)}\n\nMohon segera diperiksa\\.`;

  for (const r of recipients ?? []) {
    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: String(r.chat_id),
          text,
          parse_mode: "MarkdownV2",
        }),
      });
    } catch {
      // Notif gagal tidak boleh gagalkan seluruh request
    }
  }
}

export async function POST(req: NextRequest) {
  let body: { roomId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "body bukan JSON" }, { status: 400 });
  }

  const { roomId } = body;
  if (typeof roomId !== "string" || !UUID_RE.test(roomId)) {
    return NextResponse.json({ error: "roomId tidak valid" }, { status: 400 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";
  const ua = req.headers.get("user-agent") ?? "unknown";
  const visitorHash = hashVisitor(ip, ua);

  const supabase = createServiceClient();
  const nowMs = Date.now();

  const { data: room } = await supabase
    .from("rooms")
    .select("name")
    .eq("id", roomId)
    .maybeSingle();
  if (!room) {
    return NextResponse.json({ error: "ruangan tidak ditemukan" }, { status: 404 });
  }

  const { data: settingsRows } = await supabase.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of settingsRows ?? []) s[row.key] = row.value;
  const roomCooldown = Number(s.report_room_cooldown_minutes ?? 30);
  const visitorCooldown = Number(s.report_visitor_cooldown_minutes ?? 5);

  // Check room cooldown
  const { data: lastRoom } = await supabase
    .from("jamaah_reports")
    .select("reported_at")
    .eq("room_id", roomId)
    .order("reported_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (isRoomCoolingDown(lastRoom?.reported_at ?? null, nowMs, roomCooldown)) {
    return NextResponse.json({ message: "laporan sudah diterima" }, { status: 429 });
  }

  // Check visitor cooldown
  const { data: lastVisitor } = await supabase
    .from("jamaah_reports")
    .select("reported_at")
    .eq("visitor_hash", visitorHash)
    .eq("room_id", roomId)
    .order("reported_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (isVisitorCoolingDown(lastVisitor?.reported_at ?? null, nowMs, visitorCooldown)) {
    return NextResponse.json({ message: "laporan sudah diterima" }, { status: 429 });
  }

  // Record the report
  const { error: insertError } = await supabase
    .from("jamaah_reports")
    .insert({ room_id: roomId, visitor_hash: visitorHash });
  if (insertError) {
    return NextResponse.json({ error: "gagal menyimpan laporan" }, { status: 500 });
  }

  // Open incident (one per report — partial unique index allows NULLs on device_id)
  await supabase
    .from("incidents")
    .insert({ room_id: roomId, type: "jamaah_report", detail: "Laporan dari jamaah" });

  // Send Telegram
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (token) {
    await notifyTelegram(token, room.name);
  }

  return NextResponse.json({ message: "ok" });
}
