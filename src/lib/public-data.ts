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

export async function getHomepageEvent(): Promise<PublicEvent | null> {
  const db = createPublicClient();
  if (!db) return null;
  const { data, error } = await db.rpc("public_homepage_event").maybeSingle<PublicEvent>();
  if (error) return null;
  return data ?? null;
}

export async function getGallery(): Promise<GalleryImage[]> {
  const db = createPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("gallery_images")
    .select("id, image_path, alt")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .limit(6);
  if (error || !data) return [];
  return data.map((g) => ({ id: g.id, src: publicMediaUrl(g.image_path), alt: g.alt }));
}
