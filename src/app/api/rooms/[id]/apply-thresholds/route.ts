import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { createClient } from "@/lib/supabase/server";

interface Params { params: Promise<{ id: string }> }

// POST /api/rooms/[id]/apply-thresholds
// Body: { vocThreshold: number, usageThreshold: number }
export async function POST(req: NextRequest, { params: _params }: Params) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let body: { vocThreshold?: number; usageThreshold?: number };
  try {
    body = await req.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "body tidak valid" }, { status: 400 });
  }

  if (!body.vocThreshold || !body.usageThreshold) {
    return NextResponse.json({ error: "vocThreshold dan usageThreshold wajib diisi" }, { status: 400 });
  }

  const admin = createServiceClient();
  const updates = [
    { key: "voc_dirty_threshold", value: String(body.vocThreshold) },
    { key: "usage_dirty_threshold", value: String(body.usageThreshold) },
  ];

  for (const u of updates) {
    const { error } = await admin
      .from("settings")
      .upsert(u, { onConflict: "key" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
