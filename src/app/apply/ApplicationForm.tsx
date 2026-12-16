"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/browser";
import { MANUFACTURERS, OTHER, modelsFor, modelYears, type VehicleType } from "@/lib/vehicles";
import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES } from "@/lib/validation";
import { Field, FieldError, Input, Select, Textarea, describedBy } from "@/components/ui/Field";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight, BikeIcon, CarIcon, CheckIcon, ImageIcon } from "@/components/ui/Icons";

type Errors = Record<string, string>;
type Status = "idle" | "uploading" | "submitting" | "done";

const HEARD_FROM = ["Instagram", "A friend or member", "At a meet or event", "A garage or partner", "Search", "Other"];

function fileType(f: File): string | null {
  const t = f.type.toLowerCase();
  if ((ALLOWED_PHOTO_TYPES as readonly string[]).includes(t)) return t;
  // Some browsers leave HEIC type empty.
  if (/\.(heic|heif)$/i.test(f.name)) return "image/heic";
  if (/\.jpe?g$/i.test(f.name) && !t) return "image/jpeg";
  return null;
}

export function ApplicationForm({ intro }: { intro?: ReactNode }) {
  const uid = useId();
  const [submissionKey] = useState(() => crypto.randomUUID());
  const [startedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<Status>("idle");
  const [reference, setReference] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [vehicleType, setVehicleType] = useState<VehicleType | "">("");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");

  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [dragging, setDragging] = useState(false);
  // Snapshot of the text fields, refreshed on every change, so the step bar can show progress.
  const [values, setValues] = useState<Record<string, string>>({});
  const uploaded = useRef<{ file: File; path: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const manufacturers = vehicleType ? MANUFACTURERS[vehicleType] : [];
  const models = useMemo(
    () => (vehicleType && manufacturer && manufacturer !== OTHER ? modelsFor(vehicleType, manufacturer) : []),
    [vehicleType, manufacturer],
  );
  const years = useMemo(() => modelYears(), []);
  const showModelOther = manufacturer === OTHER || model === OTHER;
  const busy = status === "uploading" || status === "submitting";

  const has = (k: string) => (values[k] ?? "").trim().length > 0;
  const steps = [
    { title: "About you", done: has("fullName") && has("instagram") && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((values.email ?? "").trim()) && has("whatsapp") },
    {
      title: "Your vehicle",
      done:
        !!vehicleType && !!manufacturer && has("modelYear") && !!photo &&
        (manufacturer === OTHER ? has("manufacturerOther") : !!model) &&
        (!showModelOther || has("modelOther")),
    },
    { title: "Agreements", done: values.acceptRules === "on" && values.acceptPrivacy === "on" },
  ];
  const doneCount = steps.filter((st) => st.done).length;

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  useEffect(() => {
    if (status === "done") resultRef.current?.focus();
  }, [status]);

  function clearError(name: string) {
    if (errors[name]) setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== name)));
  }

  function onPhotoChange(f: File | null) {
    clearError("photo");
    clearError("photoPath");
    if (!f) return;
    const type = fileType(f);
    if (!type) {
      setErrors((e) => ({ ...e, photo: "Please choose a JPG, PNG or HEIC image." }));
      return;
    }
    if (f.size > MAX_PHOTO_BYTES) {
      setErrors((e) => ({ ...e, photo: "This photo is larger than 10 MB. Please choose a smaller one." }));
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhoto(f);
    setPreviewFailed(false);
    setPreviewUrl(URL.createObjectURL(f));
  }

  function removePhoto() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhoto(null);
    setPreviewUrl(null);
    setPreviewFailed(false);
    uploaded.current = null;
    if (fileInput.current) {
      fileInput.current.value = "";
      fileInput.current.focus();
    }
  }

  function validateClient(fd: FormData): Errors {
    const e: Errors = {};
    const req = (k: string, msg: string) => { if (!String(fd.get(k) ?? "").trim()) e[k] = msg; };
    req("fullName", "Please enter your full name.");
    req("instagram", "Please enter your Instagram username.");
    req("email", "Please enter your email address.");
    req("whatsapp", "Please enter your WhatsApp number with country code.");
    if (!vehicleType) e.vehicleType = "Please choose car or motorcycle.";
    if (vehicleType && !manufacturer) e.manufacturer = "Please select a manufacturer.";
    if (manufacturer && manufacturer !== OTHER && !model) e.model = "Please select a model.";
    if (manufacturer === OTHER) req("manufacturerOther", "Please enter the manufacturer.");
    if (showModelOther) req("modelOther", "Please enter your exact model.");
    req("modelYear", "Please select the model year.");
    if (!photo) e.photo = "Please upload a photo of your vehicle.";
    if (!fd.get("acceptRules")) e.acceptRules = "Please accept the Club Rules and Code of Conduct.";
    if (!fd.get("acceptPrivacy")) e.acceptPrivacy = "Please accept the Privacy Policy.";
    const email = String(fd.get("email") ?? "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Please enter a valid email address.";
    return e;
  }

  function focusFirstError(e: Errors) {
    const order = ["fullName", "instagram", "email", "whatsapp", "vehicleType", "manufacturer", "manufacturerOther", "model", "modelOther", "modelYear", "photo", "acceptRules", "acceptPrivacy"];
    const first = order.find((k) => e[k]);
    if (!first) return;
    const el = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`) ?? (first === "photo" ? fileInput.current : null);
    el?.focus();
  }

  async function uploadPhoto(file: File): Promise<string> {
    if (uploaded.current?.file === file) return uploaded.current.path;
    const contentType = fileType(file)!;
    const res = await fetch("/api/apply/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentType, size: file.size }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "We could not upload your photo. Please try again.");
    const supabase = createClient();
    const { error } = await supabase.storage
      .from("application-photos")
      .uploadToSignedUrl(json.path, json.token, file, { contentType, upsert: false });
    if (error) throw new Error("We could not upload your photo. Please check your connection and try again.");
    uploaded.current = { file, path: json.path };
    return json.path;
  }

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (busy) return; // duplicate-click guard
    setFormError(null);
    const fd = new FormData(ev.currentTarget);
    const clientErrors = validateClient(fd);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      setFormError("Please check the highlighted fields.");
      focusFirstError(clientErrors);
      return;
    }
    setErrors({});

    try {
      setStatus("uploading");
      const photoPath = await uploadPhoto(photo!);
      setStatus("submitting");
      const payload = {
        submissionKey,
        startedAt,
        website: String(fd.get("website") ?? ""),
        fullName: fd.get("fullName"),
        instagram: fd.get("instagram"),
        email: fd.get("email"),
        whatsapp: fd.get("whatsapp"),
        vehicleType,
        manufacturer,
        manufacturerOther: fd.get("manufacturerOther") ?? undefined,
        model: manufacturer === OTHER ? OTHER : model,
        modelOther: fd.get("modelOther") ?? undefined,
        modelYear: Number(fd.get("modelYear")),
        photoPath,
        modifications: fd.get("modifications") ?? undefined,
        referralSource: fd.get("referralSource") ?? undefined,
        acceptRules: fd.get("acceptRules") === "on",
        acceptPrivacy: fd.get("acceptPrivacy") === "on",
        marketingOptIn: fd.get("marketingOptIn") === "on",
      };
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields: Errors = json.fields ?? {};
        if (fields.photoPath || fields.photo) uploaded.current = null;
        if (fields.photoPath) fields.photo = fields.photoPath;
        setErrors(fields);
        setFormError(json.error ?? "Something went wrong. Please try again.");
        setStatus("idle");
        focusFirstError(fields);
        return;
      }
      setReference(json.reference);
      setStatus("done");
      window.scrollTo({ top: 0 });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStatus("idle");
    }
  }

  if (status === "done" && reference) {
    return (
      <div ref={resultRef} tabIndex={-1} role="status" className="outline-none">
        <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full border border-ivory/30 text-ivory">
          <CheckIcon className="size-6" />
        </span>
        <h2 className="display mt-10 text-[clamp(2.25rem,5.2vw,3.75rem)]">Application received.</h2>
        <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-ivory/85">
          Thank you for applying to MIDNIGHT. Your application is now under review. We will contact you using the
          details provided.
        </p>

        <dl className="mt-12 rounded-[var(--radius-panel)] border border-line bg-ink-2 p-6 sm:p-8">
          <dt className="text-sm text-mute">Your application reference</dt>
          <dd className="title mt-3 text-[1.75rem] tracking-[0.06em] text-ivory sm:text-[2rem]" data-testid="application-reference">{reference}</dd>
          <dd className="mt-4 text-sm leading-relaxed text-mute">Keep this reference if you need to contact us about your application.</dd>
        </dl>

        <ol className="mt-12 space-y-0 border-t border-line">
          {[
            ["Review", "Your details and vehicle are reviewed individually by the club."],
            ["Decision", "We contact you using the details you provided once a decision is made."],
            ["Welcome", "Once approved, you join the MIDNIGHT member list."],
          ].map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-2 border-b border-line py-5 sm:grid-cols-[2.5rem_9rem_1fr]">
              <span className="text-sm tabular-nums text-faint">{String(i + 1).padStart(2, "0")}</span>
              <span className="font-medium text-ivory">{t}</span>
              <span className="col-start-2 text-body leading-relaxed text-mute sm:col-start-3">{d}</span>
            </li>
          ))}
        </ol>

        <ButtonLink href="/" variant="secondary" size="lg" brand className="mt-12">
          <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
          Back to MIDNIGHT
        </ButtonLink>
      </div>
    );
  }

  const id = (n: string) => `${uid}-${n}`;
  const err = (n: string) => errors[n];

  return (
    <>
      {intro}
      <form ref={formRef} onSubmit={onSubmit} noValidate className="apply-form space-y-5 sm:space-y-7 3xl:grid 3xl:grid-cols-2 3xl:grid-rows-[auto_auto_auto_auto_1fr] 3xl:items-start 3xl:gap-x-8 3xl:gap-y-7 3xl:space-y-0" aria-busy={busy}
        onChange={(e) => {
          const fd = new FormData(e.currentTarget);
          const next: Record<string, string> = {};
          fd.forEach((v, k) => { if (typeof v === "string") next[k] = v; });
          setValues(next);
        }}>
        <Steps steps={steps} doneCount={doneCount} />
        {/* Honeypot: hidden from people and assistive tech. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
        </div>

        <div id="about-you" className={`${CARD} scroll-mt-28 3xl:col-start-1 3xl:row-start-2`}><fieldset className="space-y-6" disabled={busy}>
          <Legend n={1} title="About you" description="How we can reach you about your application." />
          <Field id={id("fullName")} label="Full name" required error={err("fullName")}>
            <Input id={id("fullName")} name="fullName" autoComplete="name" placeholder="As you'd like to be addressed" maxLength={120}
              aria-invalid={!!err("fullName")} aria-describedby={describedBy(id("fullName"), err("fullName"))} onChange={() => clearError("fullName")} />
          </Field>
          <Field id={id("instagram")} label="Instagram username" required error={err("instagram")}>
            <div className="relative">
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-mute">@</span>
              <Input id={id("instagram")} name="instagram" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="yourusername" maxLength={80} className="pl-9"
                aria-invalid={!!err("instagram")} aria-describedby={describedBy(id("instagram"), err("instagram"))} onChange={() => clearError("instagram")} />
            </div>
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id={id("email")} label="Email" required error={err("email")}>
              <Input id={id("email")} name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" maxLength={254}
                aria-invalid={!!err("email")} aria-describedby={describedBy(id("email"), err("email"))} onChange={() => clearError("email")} />
            </Field>
            <Field id={id("whatsapp")} label="WhatsApp number" required error={err("whatsapp")} hint="Include your country code.">
              <Input id={id("whatsapp")} name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="+971 50 123 4567" maxLength={24}
                aria-invalid={!!err("whatsapp")} aria-describedby={describedBy(id("whatsapp"), err("whatsapp"), true)} onChange={() => clearError("whatsapp")} />
            </Field>
          </div>
        </fieldset></div>

        <div id="your-vehicle" className={`${CARD} scroll-mt-28 3xl:col-start-2 3xl:row-span-4 3xl:row-start-2`}><fieldset className="space-y-6" disabled={busy}>
          <Legend n={2} title="Your vehicle" description="The car or motorcycle you'd bring to MIDNIGHT." />

          <div role="radiogroup" aria-labelledby={id("vt-label")} aria-describedby={err("vehicleType") ? id("vt-error") : undefined}>
            <p id={id("vt-label")} className="mb-2 text-sm font-medium text-ivory">Vehicle type <span aria-hidden="true" className="text-mute">*</span></p>
            <div className="grid grid-cols-2 gap-3">
              {(["car", "motorcycle"] as const).map((t) => (
                <label key={t}
                  className={`apply-tile group relative flex h-[5.25rem] cursor-pointer items-center gap-3.5 rounded-[var(--radius-ctl)] border bg-ink-2 px-4 transition-[border-color,background-color] duration-200 hover:border-line-strong has-[:checked]:border-ivory has-[:checked]:bg-ink-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-[1.5px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ivory sm:px-5 ${err("vehicleType") ? "border-danger/70" : "border-line"}`}>
                  <input type="radio" name="vehicleType" value={t} className="peer sr-only" checked={vehicleType === t}
                    onChange={() => { setVehicleType(t); setManufacturer(""); setModel(""); clearError("vehicleType"); }} />
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line text-mute transition-colors peer-checked:border-ivory/40 peer-checked:text-ivory">
                    {t === "car" ? <CarIcon /> : <BikeIcon />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-body font-medium">{t === "car" ? "Car" : "Motorcycle"}</span>
                    <span className="mt-0.5 hidden text-xs text-mute sm:block">{t === "car" ? "Performance car" : "Sport motorcycle"}</span>
                  </span>
                  <span aria-hidden="true" className="ml-auto hidden size-5 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-colors peer-checked:border-ivory peer-checked:bg-ivory sm:flex">
                    {vehicleType === t && <CheckIcon className="size-3" />}
                  </span>
                </label>
              ))}
            </div>
            {err("vehicleType") && <FieldError id={id("vt-error")}>{err("vehicleType")}</FieldError>}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <Field id={id("manufacturer")} label="Make" required error={err("manufacturer")}>
              <Select id={id("manufacturer")} name="manufacturer" value={manufacturer} disabled={!vehicleType}
                aria-invalid={!!err("manufacturer")} aria-describedby={describedBy(id("manufacturer"), err("manufacturer"))}
                onChange={(e) => { setManufacturer(e.target.value); setModel(""); clearError("manufacturer"); }}>
                <option value="">{vehicleType ? "Select make" : "Choose vehicle type first"}</option>
                {manufacturers.map((m) => <option key={m} value={m}>{m}</option>)}
                {vehicleType && <option value={OTHER}>Other / My vehicle isn&apos;t listed</option>}
              </Select>
            </Field>
            {manufacturer !== OTHER && (
              <Field id={id("model")} label="Model" required error={err("model")}>
                <Select id={id("model")} name="model" value={model} disabled={!manufacturer}
                  aria-invalid={!!err("model")} aria-describedby={describedBy(id("model"), err("model"))}
                  onChange={(e) => { setModel(e.target.value); clearError("model"); }}>
                  <option value="">{manufacturer ? "Select model" : "Choose make first"}</option>
                  {models.map((m) => <option key={m} value={m}>{m}</option>)}
                  {manufacturer && <option value={OTHER}>Other model / Not listed</option>}
                </Select>
              </Field>
            )}
            {manufacturer === OTHER && (
              <Field id={id("manufacturerOther")} label="Manufacturer" required error={err("manufacturerOther")}>
                <Input id={id("manufacturerOther")} name="manufacturerOther" placeholder="e.g. Pagani" maxLength={60}
                  aria-invalid={!!err("manufacturerOther")} aria-describedby={describedBy(id("manufacturerOther"), err("manufacturerOther"))} onChange={() => clearError("manufacturerOther")} />
              </Field>
            )}
          </div>

          {showModelOther && (
            <Field id={id("modelOther")} label="Exact model" required error={err("modelOther")}
              hint="Vehicles that aren't listed are reviewed individually.">
              <Input id={id("modelOther")} name="modelOther" placeholder="e.g. Huayra Roadster" maxLength={80}
                aria-invalid={!!err("modelOther")} aria-describedby={describedBy(id("modelOther"), err("modelOther"), true)} onChange={() => clearError("modelOther")} />
            </Field>
          )}

          <Field id={id("modelYear")} label="Year" required error={err("modelYear")} className="sm:max-w-[calc(50%-0.75rem)]">
            <Select id={id("modelYear")} name="modelYear" defaultValue=""
              aria-invalid={!!err("modelYear")} aria-describedby={describedBy(id("modelYear"), err("modelYear"))} onChange={() => clearError("modelYear")}>
              <option value="">Select year</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </Field>

          <div>
            <p id={id("photo-label")} className="mb-2 text-sm font-medium text-ivory">Vehicle photo <span aria-hidden="true" className="text-mute">*</span></p>
            <input ref={fileInput} id={id("photo")} name="photo" type="file" className="sr-only peer"
              accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
              aria-labelledby={id("photo-label")} aria-describedby={err("photo") ? id("photo-error") : id("photo-hint")} aria-invalid={!!err("photo")}
              onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)} />
            {photo && previewUrl ? (
              <figure className="apply-tile overflow-hidden border border-line">
                <div className="relative aspect-[16/9] bg-ink-3">
                  {!previewFailed ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                    <img src={previewUrl} alt="Preview of your vehicle photo" onError={() => setPreviewFailed(true)} className="absolute inset-0 size-full object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-sm text-mute">
                      <ImageIcon className="size-6" />
                      Preview unavailable for this format in your browser. Your photo will still be submitted.
                    </span>
                  )}
                </div>
                <figcaption className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ivory text-ink"><CheckIcon className="size-3.5" /></span>
                    <span className="min-w-0">
                    <span className="block truncate text-sm text-ivory">{photo.name}</span>
                    <span className="mt-0.5 block text-xs text-mute">Photo added, {(photo.size / 1024 / 1024).toFixed(1)} MB</span>
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <Button type="button" variant="secondary" size="sm" onClick={() => fileInput.current?.click()}>Replace</Button>
                    <Button type="button" variant="quiet" size="sm" onClick={removePhoto}>Remove</Button>
                  </span>
                </figcaption>
              </figure>
            ) : (
              <label
                htmlFor={id("photo")}
                className={`apply-tile apply-drop flex min-h-52 w-full cursor-pointer flex-col items-center justify-center gap-4 rounded-[var(--radius-ctl)] border border-dashed px-6 text-center transition-[border-color,background-color] duration-200 hover:border-mute hover:bg-ink-2 peer-focus-visible:border-ivory peer-focus-visible:bg-ink-2 sm:min-h-56 ${
                  dragging ? "border-ivory bg-ink-2" : err("photo") ? "border-danger/70" : "border-line-strong"
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); onPhotoChange(e.dataTransfer.files?.[0] ?? null); }}
              >
                <span className="flex size-12 items-center justify-center rounded-full border border-line-strong text-ivory">
                  <ImageIcon className="size-5" />
                </span>
                <span>
                  <span className="block text-body font-medium text-ivory">Add a photo of your vehicle</span>
                  <span className="mt-1 block text-sm text-mute"><span className="hidden sm:inline">Drag it here or </span><span className="underline underline-offset-4">choose a file</span></span>
                </span>
                <span id={id("photo-hint")} className="text-xs text-faint">JPG, PNG or HEIC, up to 10 MB. A clear side or three-quarter view works best.</span>
              </label>
            )}
            {err("photo") && <FieldError id={id("photo-error")}>{err("photo")}</FieldError>}
          </div>

          <Field id={id("modifications")} label="Vehicle modifications" optional>
            <Textarea id={id("modifications")} name="modifications" rows={3} maxLength={1000} placeholder="Exhaust, wheels, tune…" />
          </Field>
          <Field id={id("referralSource")} label="How did you hear about MIDNIGHT?" optional>
            <Select id={id("referralSource")} name="referralSource" defaultValue="">
              <option value="">Select an option</option>
              {HEARD_FROM.map((h) => <option key={h} value={h}>{h}</option>)}
            </Select>
          </Field>
        </fieldset></div>

        <div id="agreements" className={`${CARD} scroll-mt-28 3xl:col-start-1 3xl:row-start-3`}><fieldset className="space-y-5" disabled={busy}>
          <Legend n={3} title="Agreements" description="Please read these before you submit." />
          <Consent name="acceptRules" id={id("acceptRules")} error={err("acceptRules")} onChange={() => clearError("acceptRules")}>
            I have read and agree to the MIDNIGHT{" "}
            <Link href="/rules" target="_blank" className="text-ivory underline underline-offset-4 hover:decoration-ivory">Club Rules &amp; Code of Conduct</Link>.
            <span aria-hidden="true" className="text-mute"> *</span>
          </Consent>
          <Consent name="acceptPrivacy" id={id("acceptPrivacy")} error={err("acceptPrivacy")} onChange={() => clearError("acceptPrivacy")}>
            I have read the{" "}
            <Link href="/privacy" target="_blank" className="text-ivory underline underline-offset-4 hover:decoration-ivory">Privacy Policy</Link>{" "}
            and agree to MIDNIGHT processing my details to review my application.
            <span aria-hidden="true" className="text-mute"> *</span>
          </Consent>
          <Consent name="marketingOptIn" id={id("marketingOptIn")}>
            Optional: I&apos;d like to receive occasional MIDNIGHT news and event announcements by email.
          </Consent>
        </fieldset></div>

        <div className="space-y-4 pt-4 3xl:col-start-1 3xl:row-start-4 3xl:pt-0">
          {formError && (
            <p role="alert" className="flex items-start gap-3 rounded-[var(--radius-ctl)] border border-danger/40 bg-danger/[0.05] px-4 py-3 text-sm text-danger">{formError}</p>
          )}
          <Button type="submit" size="lg" brand className="h-16 w-full" disabled={busy}>
            {busy && <span className="spinner" aria-hidden="true" />}
            {status === "uploading" ? "Uploading photo…" : status === "submitting" ? "Submitting…" : "Submit application"}
            {!busy && <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />}
          </Button>
          <p className="text-center text-small text-mute">Membership is free. Every application is reviewed individually.</p>
        </div>
      </form>
    </>
  );
}

const CARD = "apply-card p-5 sm:p-8";

const SECTION_IDS = ["about-you", "your-vehicle", "agreements"];

/** The form is a single page. This shows which of its three sections are complete and links to each. */
function Steps({ steps, doneCount }: { steps: { title: string; done: boolean }[]; doneCount: number }) {
  return (
    <nav aria-label="Form sections" className="mb-2 3xl:col-span-2 3xl:mb-0">
      <div className="flex items-baseline justify-between gap-4 text-small">
        <span className="text-mute">One page, three sections</span>
        <span aria-live="polite" className="tabular-nums text-ivory-dim">{doneCount} of {steps.length} complete</span>
      </div>
      <ol className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
        {steps.map((st, i) => (
          <li key={st.title}>
            <a href={`#${SECTION_IDS[i]}`} className="group block rounded-sm outline-offset-4">
              <span className="relative block h-[3px] overflow-hidden rounded-full bg-line">
                <span className={`absolute inset-y-0 left-0 bg-ivory transition-[width] duration-500 ease-out ${st.done ? "w-full" : "w-0"}`} />
              </span>
              <span className={`mt-2.5 flex items-center gap-2 text-small transition-colors group-hover:text-ivory ${st.done ? "text-ivory" : "text-mute"}`}>
                {st.done ? <CheckIcon className="size-3.5 shrink-0" /> : null}
                <span className="truncate">{st.title}</span>
                {st.done && <span className="sr-only">(complete)</span>}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Legend({ n, title, description }: { n: number; title: string; description: string }) {
  return (
    <legend className="mb-7 flex w-full items-start gap-4">
      <span aria-hidden="true" className="mt-1 text-sm tabular-nums text-faint">{String(n).padStart(2, "0")}</span>
      <span>
        <span className="title block text-[1.25rem]">{title}</span>
        <span className="mt-1 block text-sm text-mute">{description}</span>
      </span>
    </legend>
  );
}

function Consent({ id, name, error, onChange, children }: { id: string; name: string; error?: string; onChange?: () => void; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-start gap-4">
        <input id={id} name={name} type="checkbox" onChange={onChange}
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 cursor-pointer appearance-none rounded-[3px] border border-line-strong bg-ink-2 transition-colors hover:border-mute checked:border-ivory checked:bg-ivory checked:bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2016%2016%22%3E%3Cpath%20d=%22m3.5%208.5%203%203%206-7%22%20fill=%22none%22%20stroke=%22%2308090B%22%20stroke-width=%221.6%22/%3E%3C/svg%3E')] aria-[invalid=true]:border-danger/70" />
        <label htmlFor={id} className="cursor-pointer text-body leading-relaxed text-ivory/80">{children}</label>
      </div>
      {error && <FieldError id={`${id}-error`} className="pl-9">{error}</FieldError>}
    </div>
  );
}
