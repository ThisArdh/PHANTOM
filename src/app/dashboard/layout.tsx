import { Suspense } from "react";
import AppNav from "@/components/AppNav";
import { NavProgress } from "@/components/Loading";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <AppNav />
      <div className="md:pl-20 lg:pl-64 print:pl-0">{children}</div>
    </>
  );
}
