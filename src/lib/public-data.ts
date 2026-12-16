import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import { SUPABASE_URL } from "@/lib/env";

export type PublicSettings = {
  contact_email: string | null;
  instagram_url: string | null;
  applications_open: boolean;
  about_text: string | null;
};

export type PublicEvent = {
  title: string;
  starts_at: string | null;
  location_name: string | null;
  visibility: "public" | "members";
  description: string | null;
  image_path: string | null;
};

export type PublicEventListItem = PublicEvent & {
  id: string;
  status: "upcoming" | "completed" | "cancelled";
  category: string | null;
  capacity: number | null;
  featured: boolean;
};

export type GalleryImage = { id: string; src: string; alt: string };

const DEFAULT_SETTINGS: PublicSettings = {
  contact_email: null,
  instagram_url: null,
  applications_open: true,
  about_text: null,
};

export function publicMediaUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/site-media/${path.split("/").map(encodeURIComponent).join("/")}`;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const db = createPublicClient();
  if (!db) return DEFAULT_SETTINGS;
  const { data, error } = await db.rpc("public_site_settings").maybeSingle<PublicSettings>();
  if (error || !data) return DEFAULT_SETTINGS;
  return data;
}

/** Published events, split into upcoming (soonest first) and past (latest first). */
export async function getPublicEvents(): Promise<{ upcoming: PublicEventListItem[]; past: PublicEventListItem[] }> {
  const db = createPublicClient();
  if (!db) return { upcoming: [], past: [] };
  const { data, error } = await db.rpc("public_events");
  if (error || !data) return { upcoming: [], past: [] };
  const rows = data as PublicEventListItem[];
  const now = Date.now();
  const isPast = (e: PublicEventListItem) => e.status === "completed" || (e.starts_at !== null && new Date(e.starts_at).getTime() < now - 6 * 3600_000);
  const upcoming = rows
    .filter((e) => !isPast(e))
    .sort((a, b) =>
      Number(b.featured) - Number(a.featured) ||
      (a.starts_at ? new Date(a.starts_at).getTime() : Infinity) - (b.starts_at ? new Date(b.starts_at).getTime() : Infinity));
  const past = rows.filter(isPast).sort((a, b) => new Date(b.starts_at ?? 0).getTime() - new Date(a.starts_at ?? 0).getTime());
  return { upcoming, past };
}

export const GALLERY_MAX = 24;

export async function getGallery(limit = GALLERY_MAX): Promise<GalleryImage[]> {
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("gallery_images")
    .select("id, image_path, alt")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error || !data) return [];
  return data.map((g) => ({ id: g.id, src: publicMediaUrl(g.image_path), alt: g.alt }));
}
