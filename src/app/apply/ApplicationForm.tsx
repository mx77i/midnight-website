"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { MANUFACTURERS, OTHER, modelsFor, modelYears, type VehicleType } from "@/lib/vehicles";
import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES } from "@/lib/validation";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { BikeIcon, CarIcon, CheckIcon, UploadIcon } from "@/components/ui/Icons";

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

export function ApplicationForm() {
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
      <div ref={resultRef} tabIndex={-1} role="status" className="py-6 outline-none">
        <span className="inline-flex size-12 items-center justify-center border border-line-strong">
          <CheckIcon className="size-5" />
        </span>
        <h2 className="display mt-8 text-2xl sm:text-3xl">Application received.</h2>
        <p className="mt-6 max-w-lg leading-relaxed text-ivory/85">
          Thank you for applying to MIDNIGHT. Your application is now under review. We will contact you using the
          details provided.
        </p>
        <dl className="mt-10 border-y border-line py-6">
          <dt className="eyebrow">Your reference</dt>
          <dd className="mt-3 font-medium tracking-[0.14em] text-ivory" data-testid="application-reference">{reference}</dd>
        </dl>
        <p className="mt-6 text-sm text-mute">Please keep this reference if you need to contact us about your application.</p>
        <Link href="/" className="mt-10 inline-block border-b border-line-strong pb-1 text-xs uppercase tracking-[0.2em] hover:border-ivory">
          Back to MIDNIGHT
        </Link>
      </div>
    );
  }

  const id = (n: string) => `${uid}-${n}`;
  const err = (n: string) => errors[n];

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-12" aria-busy={busy}>
      {/* Honeypot: hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
      </div>

      <fieldset className="space-y-6" disabled={busy}>
        <legend className="eyebrow mb-6 block w-full border-b border-line pb-4">Personal details</legend>
        <Field id={id("fullName")} label="Full name" required error={err("fullName")}>
          <Input id={id("fullName")} name="fullName" autoComplete="name" placeholder="Enter your full name" maxLength={120}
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
      </fieldset>

      <fieldset className="space-y-6" disabled={busy}>
        <legend className="eyebrow mb-6 block w-full border-b border-line pb-4">Vehicle details</legend>

        <div role="radiogroup" aria-labelledby={id("vt-label")} aria-describedby={err("vehicleType") ? id("vt-error") : undefined}>
          <p id={id("vt-label")} className="label-caps mb-2.5 text-ivory">Vehicle type <span aria-hidden="true" className="text-mute">*</span></p>
          <div className="grid grid-cols-2 gap-3">
            {(["car", "motorcycle"] as const).map((t) => (
              <label key={t}
                className="flex min-h-12 cursor-pointer items-center justify-center gap-3 border border-line text-xs font-medium uppercase tracking-[0.18em] transition-colors hover:border-line-strong has-[:checked]:border-ivory has-[:checked]:bg-ivory has-[:checked]:text-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ivory">
                <input type="radio" name="vehicleType" value={t} className="sr-only" checked={vehicleType === t}
                  onChange={() => { setVehicleType(t); setManufacturer(""); setModel(""); clearError("vehicleType"); }} />
                {t === "car" ? <CarIcon /> : <BikeIcon />}
                {t === "car" ? "Car" : "Motorcycle"}
              </label>
            ))}
          </div>
          {err("vehicleType") && <p id={id("vt-error")} role="alert" className="mt-2 text-[0.8125rem] text-danger">{err("vehicleType")}</p>}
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

        <Field id={id("modelYear")} label="Year" required error={err("modelYear")}>
          <Select id={id("modelYear")} name="modelYear" defaultValue=""
            aria-invalid={!!err("modelYear")} aria-describedby={describedBy(id("modelYear"), err("modelYear"))} onChange={() => clearError("modelYear")}>
            <option value="">Select year</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </Field>

        <div>
          <p id={id("photo-label")} className="label-caps mb-2.5 text-ivory">Vehicle photo <span aria-hidden="true" className="text-mute">*</span></p>
          <label
            htmlFor={id("photo")}
            className={`relative flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 border border-dashed px-6 py-8 text-center transition-colors hover:border-line-strong has-[:focus-visible]:border-ivory ${
              err("photo") ? "border-danger/70" : "border-line"
            }`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onPhotoChange(e.dataTransfer.files?.[0] ?? null); }}
          >
            <input ref={fileInput} id={id("photo")} name="photo" type="file" className="sr-only"
              accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
              aria-labelledby={id("photo-label")} aria-describedby={err("photo") ? id("photo-error") : id("photo-hint")} aria-invalid={!!err("photo")}
              onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)} />
            {photo && previewUrl ? (
              <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:text-left">
                {!previewFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                  <img src={previewUrl} alt="Preview of your vehicle photo" onError={() => setPreviewFailed(true)} className="h-32 w-full max-w-56 object-cover" />
                ) : (
                  <span className="flex h-32 w-full max-w-56 items-center justify-center bg-ink-3 px-4 text-xs text-mute">Preview unavailable for this format in your browser</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ivory">{photo.name}</span>
                  <span className="mt-1 block text-xs text-mute">{(photo.size / 1024 / 1024).toFixed(1)} MB · tap to replace</span>
                </span>
              </div>
            ) : (
              <>
                <UploadIcon />
                <span className="label-caps text-ivory">Upload vehicle photo</span>
                <span id={id("photo-hint")} className="text-[0.8125rem] text-mute">JPG, PNG or HEIC · Max 10 MB</span>
              </>
            )}
          </label>
          {err("photo") && <p id={id("photo-error")} role="alert" className="mt-2 text-[0.8125rem] text-danger">{err("photo")}</p>}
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
      </fieldset>

      <fieldset className="space-y-5" disabled={busy}>
        <legend className="eyebrow mb-6 block w-full border-b border-line pb-4">Agreements</legend>
        <Consent name="acceptRules" id={id("acceptRules")} error={err("acceptRules")} onChange={() => clearError("acceptRules")}>
          I have read and agree to the MIDNIGHT{" "}
          <Link href="/rules" target="_blank" className="underline underline-offset-4 hover:text-ivory">Club Rules &amp; Code of Conduct</Link>.
          <span aria-hidden="true" className="text-mute"> *</span>
        </Consent>
        <Consent name="acceptPrivacy" id={id("acceptPrivacy")} error={err("acceptPrivacy")} onChange={() => clearError("acceptPrivacy")}>
          I have read the{" "}
          <Link href="/privacy" target="_blank" className="underline underline-offset-4 hover:text-ivory">Privacy Policy</Link>{" "}
          and agree to MIDNIGHT processing my details to review my application.
          <span aria-hidden="true" className="text-mute"> *</span>
        </Consent>
        <Consent name="marketingOptIn" id={id("marketingOptIn")}>
          Optional: I&apos;d like to receive occasional MIDNIGHT news and event announcements by email.
        </Consent>
      </fieldset>

      <div className="space-y-4">
        {formError && (
          <p role="alert" className="border border-danger/40 px-4 py-3 text-sm text-danger">{formError}</p>
        )}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {status === "uploading" ? "Uploading photo…" : status === "submitting" ? "Submitting…" : "Submit application"}
        </Button>
        <p className="text-center text-xs text-faint">Membership is free. Every application is reviewed individually.</p>
      </div>
    </form>
  );
}

function Consent({ id, name, error, onChange, children }: { id: string; name: string; error?: string; onChange?: () => void; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-start gap-4">
        <input id={id} name={name} type="checkbox" onChange={onChange}
          aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-5 shrink-0 cursor-pointer appearance-none border border-line-strong bg-ink-2 checked:border-ivory checked:bg-ivory checked:bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%2016%2016%22%3E%3Cpath%20d=%22m3.5%208.5%203%203%206-7%22%20fill=%22none%22%20stroke=%22%2308090B%22%20stroke-width=%221.6%22/%3E%3C/svg%3E')] aria-[invalid=true]:border-danger/70" />
        <label htmlFor={id} className="cursor-pointer text-[0.9375rem] leading-relaxed text-ivory/85">{children}</label>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="mt-2 pl-9 text-[0.8125rem] text-danger">{error}</p>}
    </div>
  );
}
