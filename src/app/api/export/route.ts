import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(
      headers.map(h => {
        const v = row[h];
        if (v === null || v === undefined) return "";
        const s = String(v);
        return s.includes(",") || s.includes('"') || s.includes("\n")
          ? `"${s.replace(/"/g, '""')}"`
          : s;
      }).join(","),
    );
  }
  return lines.join("\n");
}

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const type = searchParams.get("type");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!from || !to) return NextResponse.json({ error: "from dan to wajib" }, { status: 400 });

  const toDate = to + "T23:59:59Z";
  const fromDate = from + "T00:00:00Z";

  let csv = "";
  let filename = "export.csv";

  if (type === "readings") {
    const { data } = await supabase
      .from("readings")
      .select("id, device_id, seq, sampled_at, voc_index, temp_c, rh_pct, battery_pct, flood, tank_level_pct, pir_count")
      .gte("sampled_at", fromDate)
      .lte("sampled_at", toDate)
      .order("sampled_at", { ascending: true })
      .limit(50000);
    csv = toCsv((data ?? []) as Record<string, unknown>[]);
    filename = `readings_${from}_${to}.csv`;
  } else if (type === "cleanings") {
    const { data } = await supabase
      .from("cleanings")
      .select("id, room_id, triggered_at, reason, notified_at, confirmed_at, verify_result, checklist")
      .gte("triggered_at", fromDate)
      .lte("triggered_at", toDate)
      .order("triggered_at", { ascending: true })
      .limit(10000);
    csv = toCsv((data ?? []) as Record<string, unknown>[]);
    filename = `cleanings_${from}_${to}.csv`;
  } else {
    return NextResponse.json({ error: "type harus readings atau cleanings" }, { status: 400 });
  }

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
