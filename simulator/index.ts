// Simulator node ESP32 — berpura-pura jadi 2 node ruangan + 1 node tandon.
// Jalankan: pnpm simulate   (env: SUPABASE_URL wajib; lihat .env.example)
//
// Tujuan (plan Fase 1): membangun & menguji seluruh alur software sebelum
// hardware tiba, sekaligus alat uji regresi logika di fase-fase berikutnya.

import {
  createDeviceState,
  nextTick,
  type DeviceSimState,
  type ScenarioName,
} from "./scenario";

const SUPABASE_URL = process.env.SUPABASE_URL;
if (!SUPABASE_URL) {
  console.error(
    "SUPABASE_URL belum di-set. Salin .env.example, isi, lalu jalankan mis.:\n" +
      '  $env:SUPABASE_URL="https://xxxx.supabase.co"; pnpm simulate',
  );
  process.exit(1);
}
const INGEST_URL = `${SUPABASE_URL}/functions/v1/ingest`;
const INTERVAL_MS = Number(process.env.SIM_INTERVAL_MS ?? 5000);
const SCENARIO = (process.env.SIM_SCENARIO ?? "normal") as ScenarioName;

const STALL_LABELS = ["Bilik 1", "Bilik 2", "Bilik 3", "Bilik 4", "Bilik 5", "Bilik 6"];

interface SimDevice {
  name: string;
  apiKey: string;
  state: DeviceSimState;
}

const devices: SimDevice[] = [
  {
    name: "Node Toilet Pria",
    apiKey: process.env.SIM_KEY_PRIA ?? "dev-node-pria",
    state: createDeviceState("room_node", STALL_LABELS),
  },
  {
    name: "Node Toilet Wanita",
    apiKey: process.env.SIM_KEY_WANITA ?? "dev-node-wanita",
    state: createDeviceState("room_node", STALL_LABELS),
  },
  {
    name: "Node Tandon Air",
    apiKey: process.env.SIM_KEY_TANDON ?? "dev-node-tandon",
    state: createDeviceState("tank_node", []),
  },
];

async function sendTick(device: SimDevice): Promise<void> {
  const tick = nextTick(device.state, {
    now: new Date(),
    rng: Math.random,
    scenario: SCENARIO,
  });
  device.state = tick.state;

  try {
    const res = await fetch(INGEST_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-device-key": device.apiKey,
      },
      body: JSON.stringify(tick.payload),
    });
    const body = await res.text();
    const ringkas =
      tick.payload.metrics.tank_level_pct !== undefined
        ? `air=${tick.payload.metrics.tank_level_pct}%`
        : `voc=${tick.payload.metrics.voc_index} pakai=${tick.payload.stall_counts?.reduce((a, s) => a + s.cumulative_count, 0)}`;
    console.log(
      `[${new Date().toLocaleTimeString("id-ID")}] ${device.name} seq=${tick.payload.seq} ${ringkas} → ${res.status} ${body}`,
    );
  } catch (err) {
    console.error(`[${device.name}] gagal kirim:`, err);
  }
}

console.log(
  `Simulator mulai → ${INGEST_URL}\n  skenario=${SCENARIO} interval=${INTERVAL_MS}ms (Ctrl+C untuk berhenti)`,
);

// Kirim sekali langsung, lalu berulang per interval
for (const d of devices) void sendTick(d);
setInterval(() => {
  for (const d of devices) void sendTick(d);
}, INTERVAL_MS);
