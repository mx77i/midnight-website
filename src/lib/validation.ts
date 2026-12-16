import { z } from "zod";
import { MANUFACTURERS, OTHER, isListedVehicle, type VehicleType } from "@/lib/vehicles";

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/heic", "image/heif"] as const;
export type PhotoType = (typeof ALLOWED_PHOTO_TYPES)[number];

/** "@Name", "instagram.com/name/", "https://www.instagram.com/name?igsh=.." -> "name" */
export function normalizeInstagram(raw: string): string {
  let v = raw.trim();
  const m = v.match(/instagram\.com\/([^/?#]+)/i);
  if (m) v = m[1];
  return v.replace(/^@+/, "").trim().toLowerCase();
}

/** "+971 50 123 4567", "00971-50-1234567" -> "+971501234567" */
export function normalizePhone(raw: string): string {
  let v = raw.trim().replace(/[\s\-().]/g, "");
  if (v.startsWith("00")) v = "+" + v.slice(2);
  return v;
}

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const applicationSchema = z
  .object({
    submissionKey: z.uuid(),
    fullName: trimmed(120).min(2, "Please enter your full name."),
    instagram: z
      .string()
      .transform(normalizeInstagram)
      .pipe(
        z
          .string()
          .regex(/^[a-z0-9._]{1,30}$/, "Please enter a valid Instagram username."),
      ),
    email: z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address.").max(254)),
    whatsapp: z
      .string()
      .transform(normalizePhone)
      .pipe(
        z
          .string()
          .regex(/^\+[1-9]\d{6,14}$/, "Please include your country code, e.g. +971 50 123 4567."),
      ),
    vehicleType: z.enum(["car", "motorcycle"], { error: "Please choose car or motorcycle." }),
    manufacturer: trimmed(60).min(1, "Please select a manufacturer."),
    manufacturerOther: optionalText(60),
    model: trimmed(80).min(1, "Please select a model."),
    modelOther: optionalText(80),
    modelYear: z.coerce
      .number({ error: "Please select the model year." })
      .int()
      .min(1950, "Please select the model year.")
      .max(new Date().getFullYear() + 1, "Please select the model year."),
    photoPath: z
      .string()
      .regex(/^incoming\/[0-9a-f-]{36}\.(jpg|png|heic)$/, "Please upload a photo of your vehicle."),
    modifications: optionalText(1000),
    referralSource: optionalText(200),
    acceptRules: z.literal(true, { error: "Please accept the Club Rules and Code of Conduct." }),
    acceptPrivacy: z.literal(true, { error: "Please accept the Privacy Policy." }),
    marketingOptIn: z.boolean().default(false),
    // Anti-spam: honeypot must be empty; form must have been open for a few seconds.
    website: z.string().max(0).optional().default(""),
    startedAt: z.number().int().positive(),
  })
  .superRefine((v, ctx) => {
    if (v.manufacturer === OTHER && !v.manufacturerOther) {
      ctx.addIssue({ code: "custom", path: ["manufacturerOther"], message: "Please enter the manufacturer." });
    }
    if (v.manufacturer !== OTHER && !MANUFACTURERS[v.vehicleType].includes(v.manufacturer)) {
      ctx.addIssue({ code: "custom", path: ["manufacturer"], message: "Please select a manufacturer." });
    }
    if ((v.model === OTHER || v.manufacturer === OTHER) && !v.modelOther) {
      ctx.addIssue({ code: "custom", path: ["modelOther"], message: "Please enter your exact model." });
    }
  });

export type ApplicationInput = z.input<typeof applicationSchema>;
export type ApplicationData = z.output<typeof applicationSchema>;

/** Resolve the final manufacturer/model strings and whether manual review is needed. */
export function resolveVehicle(v: ApplicationData) {
  const manufacturer = v.manufacturer === OTHER ? v.manufacturerOther! : v.manufacturer.replace(/\s*\(.*\)\s*$/, "");
  const model = v.model === OTHER || v.manufacturer === OTHER ? v.modelOther! : v.model;
  const listed =
    v.manufacturer !== OTHER && v.model !== OTHER && isListedVehicle(v.vehicleType as VehicleType, v.manufacturer, v.model);
  return { manufacturer, model, notListed: !listed };
}

export const uploadRequestSchema = z.object({
  contentType: z.enum(ALLOWED_PHOTO_TYPES, { error: "Please upload a JPG, PNG or HEIC image." }),
  size: z
    .number()
    .int()
    .positive()
    .max(MAX_PHOTO_BYTES, "Please choose an image smaller than 10 MB."),
});

/** Flatten zod issues to { field: message } for the form. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
