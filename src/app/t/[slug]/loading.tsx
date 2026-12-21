import { Bone } from "@/components/Loading";

export default function PublicLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md animate-appear flex-col px-5 pb-8 pt-6 md:justify-center" aria-busy="true">
      <span className="sr-only">Memuat status toilet…</span>
      <Bone className="h-8 w-32" />
      <div className="card mt-6 flex flex-col items-center gap-4 px-6 pb-8 pt-10">
        <Bone className="h-4 w-24" />
        <Bone className="h-28 w-28 rounded-full" />
        <Bone className="h-8 w-52" />
        <Bone className="h-4 w-64" />
      </div>
      <Bone className="mt-6 h-14 w-full rounded-2xl" />
    </main>
  );
}
