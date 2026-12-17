import { NextResponse, type NextRequest } from "next/server";
import { adminActionContext } from "@/lib/auth";
import { safeSearch } from "@/lib/admin-data";
import { toCsv } from "@/lib/csv";

export async function GET(request: NextRequest) {
  const ctx = await adminActionContext();
  if (!ctx.ok) return new NextResponse("Unauthorized", { status: 401 });
  const sp = request.nextUrl.searchParams;
  let query = ctx.supabase.from("members")
    .select("full_name, instagram, email, whatsapp, vehicle_type, manufacturer, model, model_year, status, joined_at, notes")
    .order("joined_at", { ascending: true });
  const status = sp.get("status"), type = sp.get("type"), q = safeSearch(sp.get("q"));
  if (status === "active" || status === "inactive") query = query.eq("status", status);
  if (type === "car" || type === "motorcycle") query = query.eq("vehicle_type", type);
  if (q) query = query.or(["full_name", "instagram", "email", "manufacturer", "model"].map((c) => `${c}.ilike."*${q}*"`).join(","));
  const { data, error } = await query;
  if (error) return new NextResponse("Export failed", { status: 500 });
  await ctx.supabase.from("admin_audit_log").insert({ actor: ctx.user.id, action: "members.exported", entity: "member", details: { count: data.length } });
  const csv = toCsv(
    ["Name", "Instagram", "Email", "WhatsApp", "Vehicle type", "Manufacturer", "Model", "Year", "Status", "Joined", "Notes"],
    data.map((m) => [m.full_name, "@" + m.instagram, m.email, m.whatsapp, m.vehicle_type, m.manufacturer, m.model, m.model_year, m.status, m.joined_at.slice(0, 10), m.notes]),
  );
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="777-car-club-members-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
