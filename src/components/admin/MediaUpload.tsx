"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { publicMediaUrlClient } from "@/lib/media";
import { buttonClass } from "@/components/ui/Button";
import { ImageIcon } from "@/components/ui/Icons";

const TYPES: Record<string, "jpg" | "png" | "webp"> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Uploads straight to the public site-media bucket (admin-only write via storage RLS). */
export function MediaUpload({ folder, name = "image_path", initialPath = "", label }: { folder: "events" | "gallery"; name?: string; initialPath?: string; label: string }) {
  const [path, setPath] = useState(initialPath);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(file: File | undefined) {
    setError(null);
    if (!file) return;
    const ext = TYPES[file.type];
    if (!ext) return setError("Please choose a JPG, PNG or WebP image.");
    if (file.size > 10 * 1024 * 1024) return setError("Please choose an image under 10 MB.");
    setBusy(true);
    const target = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await createClient().storage.from("site-media").upload(target, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
    setBusy(false);
    if (upErr) return setError("Upload failed. Please try again.");
    setPath(target);
  }

  return (
    <div>
      <span className="mb-2 block text-sm font-medium">{label}</span>
      <input type="hidden" name={name} value={path} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={publicMediaUrlClient(path)} alt="" className="aspect-[16/10] w-full rounded-[var(--radius-ctl)] border border-line object-cover sm:w-56" />
        ) : (
          <span className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-[var(--radius-ctl)] border border-dashed border-line-strong text-xs text-faint sm:w-56">
            <ImageIcon className="size-5" /> No image yet
          </span>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <label className={`${buttonClass("secondary", "sm")} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ivory`}>
            {busy && <span className="spinner" aria-hidden="true" />}
            {busy ? "Uploading…" : path ? "Replace image" : "Upload image"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => onChange(e.target.files?.[0])} />
          </label>
          {path && <button type="button" onClick={() => setPath("")} className={buttonClass("quiet", "sm")}>Remove</button>}
          <p className="w-full text-xs text-faint">JPG, PNG or WebP, up to 10 MB. Landscape works best.</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
