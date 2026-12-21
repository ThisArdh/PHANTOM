import { Bone, SkeletonPage } from "@/components/Loading";

export default function QrLoading() {
  return (
    <SkeletonPage label="Menyiapkan kode QR…">
      <div className="flex justify-between">
        <Bone className="h-9 w-32 rounded-full" />
        <Bone className="h-10 w-24 rounded-2xl" />
      </div>
      <div className="card mx-auto mt-10 flex max-w-sm flex-col items-center gap-4 p-8">
        <Bone className="h-6 w-28" />
        <Bone className="h-8 w-44" />
        <Bone className="h-56 w-56 rounded-3xl" />
        <Bone className="h-4 w-52" />
      </div>
    </SkeletonPage>
  );
}
