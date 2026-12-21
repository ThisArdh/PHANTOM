import { Bone, SkeletonPage } from "@/components/Loading";

export default function DevicesLoading() {
  return (
    <SkeletonPage label="Memuat perangkat…">
      <Bone className="h-8 w-40" />
      <Bone className="mt-2 h-4 w-56" />
      <Bone className="mt-5 h-11 w-full rounded-2xl sm:w-96" />
      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card flex items-center gap-4 p-4">
            <Bone className="h-12 w-12 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Bone className="h-4 w-36" />
              <Bone className="h-3 w-48" />
            </div>
            <Bone className="h-4 w-14" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
