import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireAdmin();
  const { count } = await supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "pending");
  return (
    <div className="min-h-dvh bg-ink lg:flex">
      <AdminNav pendingCount={count ?? 0} email={user.email ?? undefined} />
      <main id="main" className="min-w-0 flex-1 px-4 pb-24 pt-7 sm:px-6 lg:px-10 lg:pt-10 xl:px-14">
        <div className="mx-auto max-w-[100rem]">{children}</div>
      </main>
    </div>
  );
}
