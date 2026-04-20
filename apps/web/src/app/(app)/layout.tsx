import { SiteHeader } from "@/components/site-header";

export default function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#060807] bg-gradient-to-b from-emerald-950/25 via-[#060807] to-[#060807] text-zinc-100">
      <SiteHeader />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
