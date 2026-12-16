export function publicMediaUrlClient(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-media/${path.split("/").map(encodeURIComponent).join("/")}`;
}
