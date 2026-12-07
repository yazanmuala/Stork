import { AppNav } from "@/components/app-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-[radial-gradient(ellipse_at_top,_#ecfdf5_0%,_#f8fafc_45%,_#f1f5f9_100%)]">
      <AppNav />
      <main className="mx-auto w-full max-w-4xl px-4 py-6 pb-24 md:pb-10">
        {children}
      </main>
    </div>
  );
}
