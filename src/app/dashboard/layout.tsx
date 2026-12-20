import AppNav from "@/components/AppNav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppNav />
      <div className="md:pl-20 lg:pl-64 print:pl-0">{children}</div>
    </>
  );
}
