"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/browser";
import { MANUFACTURERS, OTHER, OTHER_LABEL, UNLISTED, UNLISTED_LABEL, modelsFor, modelYears } from "@/lib/vehicles";
import { ALLOWED_PHOTO_TYPES, DOCUMENTS, MAX_PHOTO_BYTES, type DocumentKey } from "@/lib/validation";
import { COUNTRIES, countryName } from "@/lib/countries";
import { Flag } from "@/components/ui/Flag";
import { Field, FieldError, Input, Textarea, describedBy } from "@/components/ui/Field";
import { Combobox, type ComboOption } from "@/components/ui/Combobox";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight, CheckIcon, ImageIcon } from "@/components/ui/Icons";

type Errors = Record<string, string>;
type Status = "idle" | "uploading" | "submitting" | "done";

type Values = {
  fullName: string;
  instagram: string;
  email: string;
  whatsapp: string;
  nationality: string;
  manufacturer: string;
  manufacturerOther: string;
  model: string;
  modelOther: string;
  modelYear: string;
  modifications: string;
  vehicleNotes: string;
  referralSource: string;
  acceptRules: boolean;
  acceptPrivacy: boolean;
  marketingOptIn: boolean;
  website: string; // honeypot
};

const EMPTY: Values = {
  fullName: "", instagram: "", email: "", whatsapp: "", nationality: "",
  manufacturer: "", manufacturerOther: "", model: "", modelOther: "", modelYear: "",
  modifications: "", vehicleNotes: "", referralSource: "",
  acceptRules: false, acceptPrivacy: false, marketingOptIn: false, website: "",
};

const STEPS = [
  { title: "Personal information", short: "You" },
  { title: "Vehicle information", short: "Vehicle" },
  { title: "Review & agreements", short: "Review" },
] as const;

/** Which step each field lives on (server errors jump back to the earliest one). */
const FIELD_STEP: Record<string, number> = {
  fullName: 0, instagram: 0, email: 0, whatsapp: 0, nationality: 0,
  carFront: 1, carRear: 1, mulkiyaFront: 1, mulkiyaBack: 1, licenceFront: 1, licenceBack: 1, documents: 1,
  manufacturer: 1, manufacturerOther: 1, model: 1, modelOther: 1, modelYear: 1, photo: 1, photoPath: 1, modifications: 1, vehicleNotes: 1,
  referralSource: 2, acceptRules: 2, acceptPrivacy: 2,
};

const HEARD_FROM = ["Instagram", "A friend or member", "At a meet or event", "A garage or partner", "Search", "Other"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MANUFACTURER_OPTIONS: ComboOption[] = MANUFACTURERS.map((m) => ({ value: m, label: m }));
const OTHER_OPTION: ComboOption[] = [{ value: OTHER, label: OTHER_LABEL }];
const UNLISTED_OPTION: ComboOption[] = [{ value: UNLISTED, label: UNLISTED_LABEL }];
const HEARD_OPTIONS: ComboOption[] = HEARD_FROM.map((h) => ({ value: h, label: h }));
const COUNTRY_OPTIONS: ComboOption[] = COUNTRIES.map(([code, name]) => ({ value: code, label: name }));
const flagIcon = (code: string) => <Flag code={code} />;

type Docs = Record<DocumentKey, File | null>;
const NO_DOCS = Object.fromEntries(DOCUMENTS.map((d) => [d.key, null])) as Docs;
const DOC_GROUPS = [
  { group: "car", title: "Car, front and rear", hint: "Full front and full rear of the same car." },
  { group: "mulkiya", title: "Mulkiya (vehicle registration card)", hint: "Front and back, all text readable." },
  { group: "licence", title: "Driving licence", hint: "Front and back, all text readable." },
] as const;

function fileType(f: File): string | null {
  const t = f.type.toLowerCase();
  if ((ALLOWED_PHOTO_TYPES as readonly string[]).includes(t)) return t;
  // Some browsers leave HEIC type empty.
  if (/\.(heic|heif)$/i.test(f.name)) return "image/heic";
  if (/\.jpe?g$/i.test(f.name) && !t) return "image/jpeg";
  return null;
}

/** Mirrors the server rule: UAE mobiles may be written locally, everything else needs a country code. */
function phoneLooksValid(raw: string) {
  let v = raw.trim().replace(/[\s\-().]/g, "");
  if (v.startsWith("00")) v = "+" + v.slice(2);
  if (/^0?5\d{8}$/.test(v)) return true;
  return /^\+[1-9]\d{6,14}$/.test(v);
}

export function ApplicationForm({ intro }: { intro?: ReactNode }) {
  const uid = useId();
  const [submissionKey] = useState(() => crypto.randomUUID());
  const [startedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<Status>("idle");
  const [reference, setReference] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [v, setV] = useState<Values>(EMPTY);

  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [docs, setDocs] = useState<Docs>(NO_DOCS);
  // Uploaded files by slot, so a retry after a failed submit doesn't upload them again.
  const uploaded = useRef(new Map<string, { file: File; path: string }>());
  const topRef = useRef<HTMLDivElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const movedStep = useRef(false);

  const isOther = v.manufacturer === OTHER;
  const models = useMemo<ComboOption[]>(() => modelsFor(v.manufacturer).map((m) => ({ value: m, label: m })), [v.manufacturer]);
  const years = useMemo<ComboOption[]>(() => modelYears().map((y) => ({ value: String(y), label: String(y) })), []);
  const showModelOther = isOther || v.model === UNLISTED;
  const busy = status === "uploading" || status === "submitting";

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  useEffect(() => { if (status === "done") resultRef.current?.focus(); }, [status]);
  // After Back/Continue, move focus to the new step's heading so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (!movedStep.current) return;
    movedStep.current = false;
    stepHeading.current?.focus({ preventScroll: true });
    const top = topRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight * 0.4) topRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setV((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key)));
  }

  function clearError(name: string) {
    if (errors[name]) setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== name)));
  }

  function onPhotoChange(f: File | null) {
    clearError("photo");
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
    uploaded.current.delete("photo");
    if (fileInput.current) {
      fileInput.current.value = "";
      fileInput.current.focus();
    }
  }

  /** Checks a chosen file; returns an error message or null. */
  function checkFile(f: File): string | null {
    if (!fileType(f)) return "Please choose a JPG, PNG or HEIC image.";
    if (f.size > MAX_PHOTO_BYTES) return "This photo is larger than 10 MB. Please choose a smaller one.";
    return null;
  }

  function onDocChange(key: DocumentKey, f: File | null) {
    clearError(key);
    if (f) {
      const problem = checkFile(f);
      if (problem) {
        setErrors((e) => ({ ...e, [key]: problem }));
        return;
      }
    }
    uploaded.current.delete(key);
    setDocs((d) => ({ ...d, [key]: f }));
  }

  function validateStep(s: number): Errors {
    const e: Errors = {};
    if (s === 0) {
      if (v.fullName.trim().length < 2) e.fullName = "Please enter your full name.";
      if (!v.instagram.trim()) e.instagram = "Please enter your Instagram username.";
      if (!v.email.trim()) e.email = "Please enter your email address.";
      else if (!EMAIL_RE.test(v.email.trim())) e.email = "Please enter a valid email address, e.g. name@example.com.";
      if (!v.whatsapp.trim()) e.whatsapp = "Please enter your WhatsApp or mobile number.";
      else if (!phoneLooksValid(v.whatsapp)) e.whatsapp = "Please include your country code, e.g. +971 50 123 4567.";
      if (!v.nationality) e.nationality = "Please select your nationality.";
    }
    if (s === 1) {
      if (!v.manufacturer) e.manufacturer = "Please select a manufacturer.";
      if (isOther) {
        if (!v.manufacturerOther.trim()) e.manufacturerOther = "Please enter the manufacturer.";
        if (!v.modelOther.trim()) e.modelOther = "Please enter the model.";
      } else if (v.manufacturer) {
        if (!v.model) e.model = "Please select a model.";
        else if (v.model === UNLISTED && !v.modelOther.trim()) e.modelOther = "Please enter your exact model.";
      }
      if (!v.modelYear) e.modelYear = "Please select the model year.";
      if (!photo) e.photo = "Please add a photo of your vehicle.";
      for (const d of DOCUMENTS) if (!docs[d.key]) e[d.key] = `Please add: ${d.label.toLowerCase()}.`;
    }
    if (s === 2) {
      if (!v.referralSource) e.referralSource = "Please tell us how you heard about 777 Car Club.";
      if (!v.acceptRules) e.acceptRules = "Please accept the Club Rules and Code of Conduct.";
      if (!v.acceptPrivacy) e.acceptPrivacy = "Please accept the Privacy Policy.";
    }
    return e;
  }

  function focusFirstError(e: Errors) {
    const order = ["fullName", "instagram", "email", "whatsapp", "nationality", "manufacturer", "manufacturerOther", "model", "modelOther", "modelYear", "photo",
      ...DOCUMENTS.map((d) => d.key), "referralSource", "acceptRules", "acceptPrivacy"];
    const first = order.find((k) => e[k]);
    if (!first) return;
    requestAnimationFrame(() => document.getElementById(`${uid}-${first}`)?.focus());
  }

  function goTo(next: number) {
    movedStep.current = true;
    setFormError(null);
    setStep(next);
  }

  function onContinue() {
    const e = validateStep(step);
    if (Object.keys(e).length) {
      setErrors(e);
      focusFirstError(e);
      return;
    }
    setErrors({});
    goTo(step + 1);
  }

  async function uploadFile(slot: string, file: File): Promise<string> {
    const cached = uploaded.current.get(slot);
    if (cached?.file === file) return cached.path;
    const contentType = fileType(file)!;
    const res = await fetch("/api/apply/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentType, size: file.size }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error ?? "We could not upload your photos. Please try again.");
    const supabase = createClient();
    const { error } = await supabase.storage
      .from("application-photos")
      .uploadToSignedUrl(json.path, json.token, file, { contentType, upsert: false });
    if (error) throw new Error("We could not upload your photos. Please check your connection and try again.");
    uploaded.current.set(slot, { file, path: json.path });
    return json.path;
  }

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (step < STEPS.length - 1) return onContinue(); // Enter on earlier steps means Continue
    if (busy) return; // duplicate-click guard
    setFormError(null);
    // Re-check every step: a step could have been edited from the review screen.
    for (let s = 0; s < STEPS.length; s++) {
      const e = validateStep(s);
      if (Object.keys(e).length) {
        setErrors(e);
        if (s !== step) goTo(s);
        focusFirstError(e);
        return;
      }
    }
    setErrors({});

    try {
      setStatus("uploading");
      const [photoPath, ...docPaths] = await Promise.all([
        uploadFile("photo", photo!),
        ...DOCUMENTS.map((d) => uploadFile(d.key, docs[d.key]!)),
      ]);
      const documents = Object.fromEntries(DOCUMENTS.map((d, i) => [d.key, docPaths[i]]));
      setStatus("submitting");
      const payload = {
        submissionKey,
        startedAt,
        website: v.website,
        fullName: v.fullName,
        instagram: v.instagram,
        email: v.email,
        whatsapp: v.whatsapp,
        nationality: v.nationality,
        manufacturer: v.manufacturer,
        manufacturerOther: isOther ? v.manufacturerOther : undefined,
        model: isOther ? "" : v.model,
        modelOther: showModelOther ? v.modelOther : undefined,
        modelYear: Number(v.modelYear),
        photoPath,
        documents,
        modifications: v.modifications || undefined,
        vehicleNotes: isOther ? v.vehicleNotes || undefined : undefined,
        referralSource: v.referralSource,
        acceptRules: v.acceptRules,
        acceptPrivacy: v.acceptPrivacy,
        marketingOptIn: v.marketingOptIn,
      };
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields: Errors = json.fields ?? {};
        if (fields.photoPath || fields.photo) uploaded.current.delete("photo");
        if (fields.photoPath) fields.photo = fields.photoPath;
        for (const d of DOCUMENTS) if (fields[d.key]) uploaded.current.delete(d.key);
        setErrors(fields);
        setFormError(json.error ?? "Something went wrong. Please try again.");
        setStatus("idle");
        const steps = Object.keys(fields).map((k) => FIELD_STEP[k]).filter((n) => n !== undefined);
        if (steps.length) {
          const first = Math.min(...steps);
          if (first !== step) goTo(first);
          focusFirstError(fields);
        }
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
        <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full border border-gold/60 text-gold">
          <CheckIcon className="size-6" />
        </span>
        <h2 className="display mt-10 text-[clamp(2.25rem,5.2vw,3.75rem)]">Application received.</h2>
        <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-ivory/85">
          Thank you for applying to 777 Car Club. Your application is now under review, and we will contact you using
          the details you provided.
        </p>

        <dl className="mt-12 rounded-[var(--radius-panel)] border border-line bg-ink-2 p-6 sm:p-8">
          <dt className="text-sm text-mute">Your application reference</dt>
          <dd className="title mt-3 text-[1.75rem] tracking-[0.06em] text-ivory sm:text-[2rem]" data-testid="application-reference">{reference}</dd>
          <dd className="mt-4 text-sm leading-relaxed text-mute">Keep this reference if you need to contact us about your application.</dd>
        </dl>

        <ol className="mt-12 border-t border-line">
          {[
            ["Review", "Your details and vehicle are reviewed individually."],
            ["Decision", "We contact you using the details you provided once a decision is made. We may ask for more information first."],
            ["Welcome", "Once approved, you are added to the member list and hear about upcoming drives."],
          ].map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-2 border-b border-line py-5 sm:grid-cols-[2.5rem_9rem_1fr]">
              <span className="text-sm tabular-nums text-gold">{i + 1}</span>
              <span className="font-medium text-ivory">{t}</span>
              <span className="col-start-2 text-body leading-relaxed text-mute sm:col-start-3">{d}</span>
            </li>
          ))}
        </ol>

        <ButtonLink href="/" variant="secondary" size="lg" brand className="mt-12">
          <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
          Back to 777 Car Club
        </ButtonLink>
      </div>
    );
  }

  const id = (n: string) => `${uid}-${n}`;
  const err = (n: string) => errors[n];
  const vehicleLabel = isOther
    ? [v.modelYear, v.manufacturerOther, v.modelOther].filter(Boolean).join(" ")
    : [v.modelYear, v.manufacturer, v.model === UNLISTED ? v.modelOther : v.model].filter(Boolean).join(" ");

  return (
    <div ref={topRef} className="scroll-mt-24">
      {intro}
      <StepIndicator step={step} />

      <form onSubmit={onSubmit} noValidate className="apply-form mt-10" aria-busy={busy}>
        {/* Honeypot: hidden from people and assistive tech. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set("website", e.target.value)} /></label>
        </div>

        <fieldset disabled={busy} className="step-panel" key={step}>
          <legend className="sr-only">{STEPS[step].title}</legend>
          <h2 ref={stepHeading} tabIndex={-1} className="text-2xl font-semibold tracking-[-0.02em] outline-none sm:text-[1.75rem]">
            {STEPS[step].title}
          </h2>

          {step === 0 && (
            <div className="mt-8 space-y-6">
              <p className="-mt-4 text-mute">How we can reach you about your application.</p>
              <Field id={id("fullName")} label="Full name" required error={err("fullName")}>
                <Input id={id("fullName")} name="fullName" autoComplete="name" placeholder="As you'd like to be addressed" maxLength={120}
                  value={v.fullName} onChange={(e) => set("fullName", e.target.value)}
                  aria-invalid={!!err("fullName")} aria-describedby={describedBy(id("fullName"), err("fullName"))} />
              </Field>
              <Field id={id("instagram")} label="Instagram username" required error={err("instagram")}>
                <div className="relative">
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-mute">@</span>
                  <Input id={id("instagram")} name="instagram" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="yourusername" maxLength={80} className="pl-9"
                    value={v.instagram} onChange={(e) => set("instagram", e.target.value)}
                    aria-invalid={!!err("instagram")} aria-describedby={describedBy(id("instagram"), err("instagram"))} />
                </div>
              </Field>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field id={id("email")} label="Email address" required error={err("email")}>
                  <Input id={id("email")} name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" maxLength={254}
                    value={v.email} onChange={(e) => set("email", e.target.value)}
                    aria-invalid={!!err("email")} aria-describedby={describedBy(id("email"), err("email"))} />
                </Field>
                <Field id={id("whatsapp")} label="WhatsApp / mobile number" required error={err("whatsapp")} hint="UAE numbers can start with 05. Other countries need the country code.">
                  <Input id={id("whatsapp")} name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" placeholder="+971 50 123 4567" maxLength={24}
                    value={v.whatsapp} onChange={(e) => set("whatsapp", e.target.value)}
                    aria-invalid={!!err("whatsapp")} aria-describedby={describedBy(id("whatsapp"), err("whatsapp"), true)} />
                </Field>
              </div>
              <Field id={id("nationality")} label="Nationality" required error={err("nationality")} className="sm:max-w-[calc(50%-0.75rem)]">
                <Combobox id={id("nationality")} value={v.nationality} options={COUNTRY_OPTIONS} icon={flagIcon}
                  placeholder="Search or select a country" emptyText="No country matches. Check the spelling."
                  invalid={!!err("nationality")} describedBy={describedBy(id("nationality"), err("nationality"))}
                  onChange={(c) => set("nationality", c)} />
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="mt-8 space-y-6">
              <p className="-mt-4 text-mute">The car you would bring to the club.</p>
              <Field id={id("manufacturer")} label="Manufacturer" required error={err("manufacturer")}>
                <Combobox id={id("manufacturer")} value={v.manufacturer} options={MANUFACTURER_OPTIONS} pinned={OTHER_OPTION}
                  placeholder="Search or select a manufacturer" emptyText="Not in the list. Choose “Other / classic vehicle” below."
                  invalid={!!err("manufacturer")} describedBy={describedBy(id("manufacturer"), err("manufacturer"))}
                  onChange={(m) => {
                    // A new manufacturer always resets the model.
                    setV((prev) => ({ ...prev, manufacturer: m, model: "", modelOther: "", manufacturerOther: m === OTHER ? prev.manufacturerOther : "" }));
                    clearError("manufacturer");
                    clearError("model");
                  }} />
              </Field>

              {isOther ? (
                <div className="space-y-6 rounded-[var(--radius-panel)] border border-gold/25 bg-gold/[0.03] p-5 sm:p-6">
                  <p className="text-sm leading-relaxed text-ivory-dim">
                    Classic, rare and custom vehicles are welcome. Tell us what it is and we will review it individually.
                  </p>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field id={id("manufacturerOther")} label="Manufacturer" required error={err("manufacturerOther")}>
                      <Input id={id("manufacturerOther")} name="manufacturerOther" placeholder="e.g. Mercedes-Benz" maxLength={60}
                        value={v.manufacturerOther} onChange={(e) => set("manufacturerOther", e.target.value)}
                        aria-invalid={!!err("manufacturerOther")} aria-describedby={describedBy(id("manufacturerOther"), err("manufacturerOther"))} />
                    </Field>
                    <Field id={id("modelOther")} label="Model" required error={err("modelOther")}>
                      <Input id={id("modelOther")} name="modelOther" placeholder="e.g. 300 SL Gullwing" maxLength={80}
                        value={v.modelOther} onChange={(e) => set("modelOther", e.target.value)}
                        aria-invalid={!!err("modelOther")} aria-describedby={describedBy(id("modelOther"), err("modelOther"))} />
                    </Field>
                  </div>
                </div>
              ) : (
                <>
                  <Field id={id("model")} label="Model" required error={err("model")} hint={v.manufacturer ? undefined : "Choose the manufacturer first."}>
                    <Combobox id={id("model")} value={v.model} options={models} pinned={v.manufacturer ? UNLISTED_OPTION : []}
                      disabled={!v.manufacturer} placeholder={v.manufacturer ? `Search ${v.manufacturer} models` : "Select a model"}
                      emptyText="Not in the list. Choose “My model isn't listed” below."
                      invalid={!!err("model")} describedBy={describedBy(id("model"), err("model"), !v.manufacturer)}
                      onChange={(m) => { setV((prev) => ({ ...prev, model: m, modelOther: m === UNLISTED ? prev.modelOther : "" })); clearError("model"); }} />
                  </Field>
                  {v.model === UNLISTED && (
                    <Field id={id("modelOther")} label="Your model" required error={err("modelOther")} hint="Models that aren't listed are reviewed individually.">
                      <Input id={id("modelOther")} name="modelOther" placeholder="Exact model and trim" maxLength={80}
                        value={v.modelOther} onChange={(e) => set("modelOther", e.target.value)}
                        aria-invalid={!!err("modelOther")} aria-describedby={describedBy(id("modelOther"), err("modelOther"), true)} />
                    </Field>
                  )}
                </>
              )}

              <Field id={id("modelYear")} label="Model year" required error={err("modelYear")} className="sm:max-w-[calc(50%-0.75rem)]">
                <Combobox id={id("modelYear")} value={v.modelYear} options={years} placeholder="Type or select a year" inputMode="numeric"
                  invalid={!!err("modelYear")} describedBy={describedBy(id("modelYear"), err("modelYear"))}
                  onChange={(y) => set("modelYear", y)} />
              </Field>

              <div>
                <p id={id("photo-label")} className="mb-2 text-sm font-medium text-ivory">Vehicle photo <span aria-hidden="true" className="text-mute">*</span></p>
                <input ref={fileInput} id={id("photo")} name="photo" type="file" className="peer sr-only"
                  accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
                  aria-labelledby={id("photo-label")} aria-describedby={err("photo") ? id("photo-error") : id("photo-hint")} aria-invalid={!!err("photo")}
                  onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)} />
                {photo && previewUrl ? (
                  <figure className="overflow-hidden rounded-[var(--radius-panel)] border border-line bg-ink-2">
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
                        <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gold text-ink"><CheckIcon className="size-3.5" /></span>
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
                    className={`flex min-h-48 w-full cursor-pointer flex-col items-center justify-center gap-4 rounded-[var(--radius-panel)] border border-dashed bg-ink-2 px-6 text-center transition-[border-color,background-color] duration-200 hover:border-mute hover:bg-ink-3 peer-focus-visible:border-gold peer-focus-visible:bg-ink-3 sm:min-h-52 ${
                      dragging ? "border-gold bg-ink-3" : err("photo") ? "border-danger/70" : "border-line-strong"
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

              <section aria-labelledby={id("docs-title")} className="space-y-6 rounded-[var(--radius-panel)] border border-line p-5 sm:p-6">
                <div>
                  <h3 id={id("docs-title")} className="text-body font-semibold text-ivory">Verification photos</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mute">
                    Used only to confirm the car is yours. Stored privately and seen only by the club&apos;s administrators.
                  </p>
                </div>
                {DOC_GROUPS.map((g) => (
                  <fieldset key={g.group}>
                    <legend className="text-sm font-medium text-ivory">{g.title} <span aria-hidden="true" className="text-mute">*</span></legend>
                    <p className="mt-1 text-small text-mute">{g.hint}</p>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {DOCUMENTS.filter((d) => d.group === g.group).map((d) => (
                        <UploadTile key={d.key} id={id(d.key)} label={d.label} file={docs[d.key]} error={err(d.key)}
                          onChange={(f) => onDocChange(d.key, f)} />
                      ))}
                    </div>
                  </fieldset>
                ))}
                {err("documents") && <FieldError id={id("documents-error")}>{err("documents")}</FieldError>}
              </section>

              {isOther ? (
                <Field id={id("vehicleNotes")} label="Tell us about the car" optional hint="History, originality, restoration or anything that makes it special.">
                  <Textarea id={id("vehicleNotes")} name="vehicleNotes" rows={4} maxLength={1000} value={v.vehicleNotes} onChange={(e) => set("vehicleNotes", e.target.value)}
                    aria-describedby={`${id("vehicleNotes")}-hint`} />
                </Field>
              ) : (
                <Field id={id("modifications")} label="Modifications or details" optional>
                  <Textarea id={id("modifications")} name="modifications" rows={3} maxLength={1000} placeholder="Exhaust, wheels, tune, special specification…"
                    value={v.modifications} onChange={(e) => set("modifications", e.target.value)} />
                </Field>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="mt-8 space-y-8">
              <p className="-mt-4 text-mute">Check your details, then read and accept the agreements.</p>
              <div className="divide-y divide-line rounded-[var(--radius-panel)] border border-line bg-ink-2">
                <ReviewBlock title="Personal information" onEdit={() => goTo(0)}>
                  <ReviewRow k="Name" v={v.fullName} />
                  <ReviewRow k="Instagram" v={`@${v.instagram.replace(/^@+/, "")}`} />
                  <ReviewRow k="Email" v={v.email} />
                  <ReviewRow k="WhatsApp" v={v.whatsapp} />
                  <ReviewRow k="Nationality" v={countryName(v.nationality) ?? ""} />
                </ReviewBlock>
                <ReviewBlock title="Vehicle" onEdit={() => goTo(1)}>
                  <div className="flex gap-4 py-1">
                    {previewUrl && !previewFailed && (
                      // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                      <img src={previewUrl} alt="" className="h-16 w-24 shrink-0 rounded-[var(--radius-ctl)] object-cover" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-ivory">{vehicleLabel}</p>
                      {(isOther || v.model === UNLISTED) && <p className="mt-1 text-sm text-gold">Reviewed individually</p>}
                      <p className="mt-1 text-sm text-mute">{1 + DOCUMENTS.filter((d) => docs[d.key]).length} photos added: vehicle, car front and rear, Mulkiya, driving licence</p>
                    </div>
                  </div>
                </ReviewBlock>
              </div>

              <Field id={id("referralSource")} label="How did you hear about 777 Car Club?" required error={err("referralSource")}>
                <Combobox id={id("referralSource")} value={v.referralSource} options={HEARD_OPTIONS} placeholder="Select an option"
                  invalid={!!err("referralSource")} describedBy={describedBy(id("referralSource"), err("referralSource"))}
                  onChange={(h) => set("referralSource", h)} />
              </Field>

              <div className="space-y-4">
                <Consent id={id("acceptRules")} checked={v.acceptRules} onChange={(c) => set("acceptRules", c)} error={err("acceptRules")}>
                  I have read and agree to the 777 Car Club{" "}
                  <Link href="/rules" target="_blank" className="text-ivory underline underline-offset-4 hover:decoration-gold">Club Rules &amp; Code of Conduct</Link>.
                  <span aria-hidden="true" className="text-mute"> *</span>
                </Consent>
                <Consent id={id("acceptPrivacy")} checked={v.acceptPrivacy} onChange={(c) => set("acceptPrivacy", c)} error={err("acceptPrivacy")}>
                  I have read the{" "}
                  <Link href="/privacy" target="_blank" className="text-ivory underline underline-offset-4 hover:decoration-gold">Privacy Policy</Link>{" "}
                  and agree to 777 Car Club processing my details to review my application.
                  <span aria-hidden="true" className="text-mute"> *</span>
                </Consent>
                <Consent id={id("marketingOptIn")} checked={v.marketingOptIn} onChange={(c) => set("marketingOptIn", c)}>
                  Optional: send me occasional club news and event announcements by email.
                </Consent>
              </div>
            </div>
          )}
        </fieldset>

        <div className="mt-10 space-y-4 border-t border-line pt-8">
          {formError && (
            <p role="alert" className="flex items-start gap-3 rounded-[var(--radius-ctl)] border border-danger/40 bg-danger/[0.05] px-4 py-3 text-sm text-danger">{formError}</p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {step > 0 ? (
              <Button type="button" variant="ghost" size="lg" brand onClick={() => { setErrors({}); goTo(step - 1); }} disabled={busy} className="border-line-strong">
                <ArrowLeft className="size-4" /> Back
              </Button>
            ) : <span className="hidden sm:block" />}
            {step < STEPS.length - 1 ? (
              <Button type="button" size="lg" brand onClick={onContinue} className="sm:min-w-52">
                Continue <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            ) : (
              <Button type="submit" size="lg" brand className="sm:min-w-64" disabled={busy}>
                {busy && <span className="spinner" aria-hidden="true" />}
                {status === "uploading" ? "Uploading photos…" : status === "submitting" ? "Submitting…" : "Submit application"}
                {!busy && <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />}
              </Button>
            )}
          </div>
          <p className="text-small text-mute">Membership is complimentary. Every application is reviewed individually.</p>
        </div>
      </form>
    </div>
  );
}

function StepIndicator({ step }: { step: number }) {
  return (
    <nav aria-label="Application progress">
      <p className="sr-only" aria-live="polite">Step {step + 1} of {STEPS.length}: {STEPS[step].title}</p>
      <ol className="grid grid-cols-3 gap-2 sm:gap-3">
        {STEPS.map((s, i) => {
          const state = i < step ? "done" : i === step ? "current" : "todo";
          return (
            <li key={s.title} aria-current={state === "current" ? "step" : undefined}>
              <span className="relative block h-[2px] overflow-hidden rounded-full bg-line">
                <span className={`absolute inset-y-0 left-0 transition-[width] duration-500 ease-out ${state === "todo" ? "w-0" : "w-full"} ${state === "current" ? "bg-gold" : "bg-ivory/70"}`} />
              </span>
              <span className={`mt-3 flex items-center gap-2 text-small ${state === "todo" ? "text-faint" : "text-ivory"}`}>
                <span className={`tabular-nums ${state === "current" ? "text-gold" : ""}`}>{state === "done" ? <CheckIcon className="size-3.5" /> : i + 1}</span>
                <span className="truncate"><span className="sm:hidden">{s.short}</span><span className="hidden sm:inline">{s.title}</span></span>
                {state === "done" && <span className="sr-only">(complete)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <div className="p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h3 className="text-sm font-medium text-mute">{title}</h3>
        <button type="button" onClick={onEdit} className="rounded-[var(--radius-ctl)] px-2 py-1 text-sm font-medium text-ivory underline-offset-4 hover:text-gold hover:underline">
          Edit<span className="sr-only"> {title.toLowerCase()}</span>
        </button>
      </div>
      {children}
    </div>
  );
}

function ReviewRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-1 text-sm sm:grid-cols-[8rem_1fr]">
      <span className="text-faint">{k}</span>
      <span className="min-w-0 break-words text-ivory">{v}</span>
    </div>
  );
}

function Consent({ id, checked, onChange, error, children }: { id: string; checked: boolean; onChange: (c: boolean) => void; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={`flex cursor-pointer items-start gap-4 rounded-[var(--radius-ctl)] border bg-ink-2 p-4 transition-colors hover:border-line-strong has-[:checked]:border-line-strong ${error ? "border-danger/60" : "border-line"}`}>
        <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
          <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
            aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
            className="peer size-5 cursor-pointer appearance-none rounded-[0.25rem] border border-line-hover bg-ink transition-colors checked:border-gold checked:bg-gold focus-visible:outline focus-visible:outline-[1.5px] focus-visible:outline-offset-2 focus-visible:outline-gold" />
          <CheckIcon className="pointer-events-none absolute size-3.5 text-ink opacity-0 peer-checked:opacity-100" />
        </span>
        <span className="text-sm leading-relaxed text-ivory-dim">{children}</span>
      </label>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

/** Compact image picker for one verification photo: preview, replace and remove. */
function UploadTile({ id, label, file, error, onChange }: {
  id: string; label: string; file: File | null; error?: string; onChange: (f: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const [failedFor, setFailedFor] = useState<File | null>(null);
  const failed = failedFor === file;

  return (
    <div>
      <input ref={input} id={id} type="file" className="peer sr-only" accept="image/jpeg,image/png,image/heic,image/heif,.heic,.heif"
        aria-label={`${label}${file ? ` (added: ${file.name})` : ""}`} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => { onChange(e.target.files?.[0] ?? null); e.target.value = ""; }} />
      {file ? (
        <div className="overflow-hidden rounded-[var(--radius-ctl)] border border-line bg-ink-2">
          <div className="relative aspect-[3/2] bg-ink-3">
            {url && !failed ? (
              // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
              <img src={url} alt="" onError={() => setFailedFor(file)} className="absolute inset-0 size-full object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center px-3 text-center text-xs text-mute">Preview unavailable. It will still be sent.</span>
            )}
          </div>
          <div className="px-3 pb-2 pt-2.5">
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-ivory">
              <CheckIcon className="size-3 shrink-0 text-gold" /><span className="truncate">{label}</span>
            </span>
            <span className="-ml-1.5 mt-1 flex gap-1">
              <button type="button" onClick={() => input.current?.click()} className="rounded px-1.5 py-1 text-xs text-mute hover:text-ivory">
                Replace<span className="sr-only"> {label}</span>
              </button>
              <button type="button" onClick={() => { onChange(null); input.current?.focus(); }} className="rounded px-1.5 py-1 text-xs text-mute hover:text-ivory">
                Remove<span className="sr-only"> {label}</span>
              </button>
            </span>
          </div>
        </div>
      ) : (
        <label htmlFor={id}
          className={`flex aspect-[3/2] cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-ctl)] border border-dashed bg-ink-2 px-3 text-center transition-colors hover:border-mute hover:bg-ink-3 peer-focus-visible:border-gold peer-focus-visible:bg-ink-3 ${
            error ? "border-danger/70" : "border-line-strong"
          }`}>
          <ImageIcon className="size-5 text-mute" />
          <span className="text-sm text-ivory">{label}</span>
          <span className="text-xs text-mute">Add photo</span>
        </label>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}
