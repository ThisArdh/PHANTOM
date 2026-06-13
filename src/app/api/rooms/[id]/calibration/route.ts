import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface Params { params: Promise<{ id: string }> }

// POST /api/rooms/[id]/calibration — mulai kalibrasi
// Body: { days: number }
export async function POST(req: NextRequest, { params }: Params) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  let days = 14;
  try {
    const body = await req.json() as { days?: number };
    if (body.days && body.days > 0 && body.days <= 90) days = body.days;
  } catch { /* pakai default */ }

  const until = new Date();
  until.setDate(until.getDate() + days);

  const { error } = await supabase
    .from("rooms")
    .update({ calibration_until: until.toISOString() })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, calibration_until: until.toISOString() });
}

// DELETE /api/rooms/[id]/calibration — akhiri kalibrasi
export async function DELETE(_req: NextRequest, { params }: Params) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const { error } = await supabase
    .from("rooms")
    .update({ calibration_until: null })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
