import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireAdmin();
  const { count } = await supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "pending");
  return (
    <div className="min-h-dvh bg-ink lg:flex">
      <AdminNav pendingCount={count ?? 0} />
      <main id="main" className="min-w-0 flex-1 px-4 pb-20 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
