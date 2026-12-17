import { z } from "zod";
import { MIN_MODEL_YEAR, OTHER, UNLISTED, isListedVehicle, isManufacturer, modelsFor } from "@/lib/vehicles";
import { isCountryCode } from "@/lib/countries";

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

/**
 * "+971 50 123 4567", "00971-50-1234567" -> "+971501234567".
 * UAE mobile numbers written locally ("050 123 4567", "50 123 4567") get +971.
 * Any other number must include its country code.
 */
export function normalizePhone(raw: string): string {
  let v = raw.trim().replace(/[\s\-().]/g, "");
  if (v.startsWith("00")) v = "+" + v.slice(2);
  if (/^0?5\d{8}$/.test(v)) v = "+971" + v.replace(/^0/, "");
  if (/^\+9710/.test(v)) v = "+971" + v.slice(5); // "+971 050…" -> "+97150…"
  return v;
}

/**
 * Extra images every new application must include, besides the main vehicle photo.
 * Keys are the form/API field names; `column` is the applications column; all are private.
 */
export const DOCUMENTS = [
  { key: "carFront", column: "car_front_path", label: "Car, front", group: "car" },
  { key: "carRear", column: "car_rear_path", label: "Car, rear", group: "car" },
  { key: "mulkiyaFront", column: "mulkiya_front_path", label: "Mulkiya, front", group: "mulkiya" },
  { key: "mulkiyaBack", column: "mulkiya_back_path", label: "Mulkiya, back", group: "mulkiya" },
  { key: "licenceFront", column: "licence_front_path", label: "Driving licence, front", group: "licence" },
  { key: "licenceBack", column: "licence_back_path", label: "Driving licence, back", group: "licence" },
] as const;
export type DocumentKey = (typeof DOCUMENTS)[number]["key"];

const uploadPath = (message: string) => z.string({ error: message }).regex(/^incoming\/[0-9a-f-]{36}\.(jpg|png|heic)$/, message);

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
    nationality: z.string({ error: "Please select your nationality." }).refine(isCountryCode, "Please select your nationality."),
    manufacturer: trimmed(60).min(1, "Please select a manufacturer."),
    manufacturerOther: optionalText(60),
    model: trimmed(80).optional().default(""),
    modelOther: optionalText(80),
    modelYear: z.coerce
      .number({ error: "Please select the model year." })
      .int("Please select the model year.")
      .min(MIN_MODEL_YEAR, "Please select the model year.")
      .max(new Date().getFullYear() + 1, "Please select the model year."),
    photoPath: z
      .string()
      .regex(/^incoming\/[0-9a-f-]{36}\.(jpg|png|heic)$/, "Please upload a photo of your vehicle."),
    documents: z.object({
      carFront: uploadPath("Please add a photo of the front of the car."),
      carRear: uploadPath("Please add a photo of the rear of the car."),
      mulkiyaFront: uploadPath("Please add the front of your Mulkiya."),
      mulkiyaBack: uploadPath("Please add the back of your Mulkiya."),
      licenceFront: uploadPath("Please add the front of your driving licence."),
      licenceBack: uploadPath("Please add the back of your driving licence."),
    }, { error: "Please add the required photos." }),
    modifications: optionalText(1000),
    vehicleNotes: optionalText(1000),
    referralSource: trimmed(200).min(1, "Please tell us how you heard about 777 Car Club."),
    acceptRules: z.literal(true, { error: "Please accept the Club Rules and Code of Conduct." }),
    acceptPrivacy: z.literal(true, { error: "Please accept the Privacy Policy." }),
    marketingOptIn: z.boolean().default(false),
    // Anti-spam: honeypot must be empty; form must have been open for a few seconds.
    website: z.string().max(0).optional().default(""),
    startedAt: z.number().int().positive(),
  })
  .superRefine((v, ctx) => {
    const paths = [v.photoPath, ...Object.values(v.documents)];
    if (new Set(paths).size !== paths.length) {
      ctx.addIssue({ code: "custom", path: ["documents"], message: "Each photo must be a separate upload." });
    }
    if (v.manufacturer === OTHER) {
      if (!v.manufacturerOther) ctx.addIssue({ code: "custom", path: ["manufacturerOther"], message: "Please enter the manufacturer." });
      if (!v.modelOther) ctx.addIssue({ code: "custom", path: ["modelOther"], message: "Please enter the model." });
      return;
    }
    if (!isManufacturer(v.manufacturer)) {
      ctx.addIssue({ code: "custom", path: ["manufacturer"], message: "Please select a manufacturer." });
      return;
    }
    if (v.model === UNLISTED) {
      if (!v.modelOther) ctx.addIssue({ code: "custom", path: ["modelOther"], message: "Please enter your exact model." });
    } else if (!modelsFor(v.manufacturer).includes(v.model)) {
      ctx.addIssue({ code: "custom", path: ["model"], message: "Please select a model." });
    }
  });

export type ApplicationInput = z.input<typeof applicationSchema>;
export type ApplicationData = z.output<typeof applicationSchema>;

/** Resolve the final manufacturer/model strings and which kind of manual review is needed. */
export function resolveVehicle(v: ApplicationData) {
  const other = v.manufacturer === OTHER;
  const manufacturer = other ? v.manufacturerOther! : v.manufacturer;
  const model = other || v.model === UNLISTED ? v.modelOther! : v.model;
  const listed = !other && isListedVehicle(v.manufacturer, model);
  return { manufacturer, model, notListed: !listed, otherVehicle: other };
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
    const key = String((issue.path[0] === "documents" && issue.path[1]) || issue.path[0] || "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
