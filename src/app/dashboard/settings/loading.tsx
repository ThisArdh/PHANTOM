import { Bone, SkeletonPage } from "@/components/Loading";

export default function SettingsLoading() {
  return (
    <SkeletonPage label="Memuat pengaturan…">
      <div className="grid gap-3 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="rounded-[1.75rem] bg-ink p-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 animate-pulse rounded-[10px] bg-white/15" />
            <div className="flex-1 space-y-2">
              <div className="h-6 w-32 animate-pulse rounded-lg bg-white/15" />
              <div className="h-3 w-44 animate-pulse rounded-lg bg-white/10" />
            </div>
          </div>
          <div className="mt-6 h-16 animate-pulse rounded-2xl bg-white/[0.07]" />
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card flex items-center gap-3 p-5">
              <Bone className="h-10 w-10" />
              <div className="flex-1 space-y-2">
                <Bone className="h-4 w-48" />
                <Bone className="h-3 w-3/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
