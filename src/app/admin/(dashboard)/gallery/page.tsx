import { requireAdmin } from "@/lib/auth";
import { GALLERY_MAX, publicMediaUrl } from "@/lib/public-data";
import { PageHeader } from "@/components/admin/PageHeader";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { EmptyState, Panel, PanelHeader } from "@/components/admin/ui";
import { Field, Input } from "@/components/ui/Field";
import { ImageIcon } from "@/components/ui/Icons";
import { addGalleryImage, removeGalleryImage } from "@/app/admin/actions";

export default async function GalleryAdminPage() {
  const { supabase } = await requireAdmin();
  const { data: gallery, error } = await supabase.from("gallery_images").select("id, image_path, alt").order("sort_order").order("created_at");
  const n = gallery?.length ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader title="Gallery" description="Photography on the public Gallery page. Use real club drives and members' cars, with permission." />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start">
        <Panel aria-labelledby="g-photos" className="overflow-hidden">
          <PanelHeader id="g-photos" title="Published photos" description={`${n} of ${GALLERY_MAX}. Shown in this order.`} />
          {error ? (
            <p role="alert" className="px-6 py-10 text-danger">The gallery could not be loaded.</p>
          ) : n === 0 ? (
            <EmptyState icon={<ImageIcon className="size-[18px]" />} title="No club photos yet."
              body="The website currently shows licensed preview imagery, labelled as such. It is replaced as soon as you add the first photo." />
          ) : (
            <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-5 2xl:grid-cols-4">
              {gallery!.map((g) => (
                <li key={g.id} className="overflow-hidden rounded-[var(--radius-ctl)] border border-line bg-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={publicMediaUrl(g.image_path)} alt={g.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  <div className="flex items-start justify-between gap-2 p-2.5">
                    <p className="line-clamp-2 text-small text-mute">{g.alt}</p>
                    <ConfirmAction action={removeGalleryImage} hidden={{ id: g.id }} trigger="Remove" triggerVariant="ghost"
                      title="Remove this photo?" body="It disappears from the website and the file is deleted." confirmLabel="Remove" confirmVariant="danger" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel aria-labelledby="g-add">
          <PanelHeader id="g-add" title="Add a photo" />
          {n < GALLERY_MAX ? (
            <ActionForm action={addGalleryImage} resetOnSuccess className="space-y-5 p-5 sm:p-6">
              <MediaUpload folder="gallery" label="Photo" />
              <Field id="alt" label="Describe the photo" required hint="For screen readers and the photo viewer, e.g. “Two GT3s on the Jebel Jais road at dawn”."><Input id="alt" name="alt" maxLength={200} /></Field>
              <SubmitButton label="Add to gallery" variant="secondary" />
            </ActionForm>
          ) : (
            <p className="p-6 text-sm text-mute">The gallery is full. Remove a photo to add another.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
