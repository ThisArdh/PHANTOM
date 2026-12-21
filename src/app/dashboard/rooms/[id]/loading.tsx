import { Bone, SkeletonPage } from "@/components/Loading";

export default function RoomLoading() {
  return (
    <SkeletonPage label="Memuat riwayat ruangan…">
      <div className="flex items-center gap-4">
        <Bone className="h-11 w-11 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Bone className="h-7 w-48 max-w-full" />
          <Bone className="h-4 w-72 max-w-full" />
        </div>
        <Bone className="h-10 w-32 rounded-2xl" />
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="card flex items-center gap-5 p-5">
          <Bone className="h-24 w-24 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-24" />
            <Bone className="h-3 w-20" />
          </div>
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="card space-y-3 p-5">
            <Bone className="h-10 w-10" />
            <Bone className="h-3 w-40" />
            <Bone className="h-6 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-7 flex items-center justify-between">
        <Bone className="h-5 w-32" />
        <Bone className="h-10 w-56 rounded-2xl" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="card p-5">
            <Bone className="h-4 w-36" />
            {/* Kerangka grafik: kolom-kolom dengan tinggi bervariasi */}
            <div className="mt-5 flex h-48 items-end gap-1.5">
              {[40, 55, 48, 62, 50, 70, 58, 66, 52, 75, 60, 80, 68, 72].map((h, j) => (
                <div key={j} className="flex-1" style={{ height: `${h}%` }}>
                  <Bone className="h-full w-full rounded-md" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
