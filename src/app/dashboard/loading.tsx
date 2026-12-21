import { Bone, SkeletonPage } from "@/components/Loading";

export default function DashboardLoading() {
  return (
    <SkeletonPage label="Memuat kondisi toilet…">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Bone className="h-4 w-28" />
          <Bone className="h-8 w-44" />
          <Bone className="h-4 w-64" />
        </div>
        <Bone className="h-14 w-60 rounded-card" />
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-5">
        <div className="card flex items-center gap-6 p-6 lg:col-span-3">
          <Bone className="h-28 w-28 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3">
            <Bone className="h-4 w-32" />
            <Bone className="h-6 w-4/5" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card flex items-center gap-3 p-4">
              <Bone className="h-10 w-10 shrink-0" />
              <div className="flex-1 space-y-2">
                <Bone className="h-3 w-16" />
                <Bone className="h-5 w-8" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <Bone className="ml-1 mt-8 h-5 w-24" />
      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card space-y-4 p-5">
            <div className="flex items-center gap-3">
              <Bone className="h-12 w-12 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <Bone className="h-4 w-28" />
                <Bone className="h-4 w-20 rounded-full" />
              </div>
            </div>
            <Bone className="h-3 w-3/4" />
            <Bone className="h-2 w-full rounded-full" />
            <Bone className="h-2 w-full rounded-full" />
            <div className="grid grid-cols-3 gap-2">
              <Bone className="h-12 rounded-2xl" />
              <Bone className="h-12 rounded-2xl" />
              <Bone className="h-12 rounded-2xl" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
