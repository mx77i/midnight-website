/**
 * 777 Car Club — vehicle catalogue (single source of truth).
 *
 * This is the APPROVED catalogue (777 Car Club, December 2026). Only the manufacturers and the
 * exact models below are offered. Do not add trims, variants or other models without approval.
 *
 * Vehicles outside the catalogue are still accepted for manual review, never approved
 * automatically: "My model isn't listed" (approved manufacturer, other model) and
 * "Other / classic vehicle" (any other manufacturer or a classic).
 *
 * The form, server validation and admin "Not in catalogue" flag all read from this file.
 * Historical applications keep the vehicle they were submitted with; the database has no
 * catalogue constraint, and the "Not in catalogue" flag is stored when an application arrives.
 */

export const CATALOGUE_STATUS: "provisional" | "approved" = "approved";

/** Approved manufacturers, alphabetical as approved. */
export const MANUFACTURERS = [
  "Alfa Romeo",
  "Aston Martin",
  "Audi",
  "Bentley",
  "BMW",
  "Brabus",
  "Bugatti",
  "Dallara",
  "De Tomaso",
  "Ferrari",
  "Ford",
  "Gordon Murray Automotive",
  "KTM",
  "Koenigsegg",
  "Lamborghini",
  "Maserati",
  "McLaren",
  "Mercedes-AMG",
  "Pagani",
  "Pininfarina",
  "Porsche",
  "Rimac",
  "RUF Automobile",
  "W Motors",
  "Zenvo",
] as const;

export type Manufacturer = (typeof MANUFACTURERS)[number];

/** Option value for "Other / classic vehicle" in the manufacturer list. */
export const OTHER = "__other__";
/** Option value for "My model isn't listed" in the model list. */
export const UNLISTED = "__unlisted__";

export const OTHER_LABEL = "Other / classic vehicle";
export const UNLISTED_LABEL = "My model isn't listed";

/** Approved models per manufacturer, exactly as approved. */
export const MODELS: Record<Manufacturer, readonly string[]> = {
  "Alfa Romeo": ["4C", "8C Competizione", "33 Stradale"],
  "Aston Martin": ["DB11", "DB12", "DBS", "DBX707", "Vanquish", "Valhalla", "Valkyrie"],
  Audi: ["R8", "RS e-tron GT"],
  Bentley: ["Continental GT", "Batur"],
  BMW: ["M2 CS", "M3 CS", "M4 CS", "M4 CSL", "M4 GTS", "M5 CS"],
  Brabus: ["Brabus 800", "Brabus 900", "Rocket 900", "Rocket 1000"],
  Bugatti: ["Chiron", "Chiron Sport", "Chiron Super Sport", "Divo", "Tourbillon"],
  Dallara: ["Stradale"],
  "De Tomaso": ["Pantera", "Mangusta", "P72"],
  Ferrari: ["296 GTB", "296 GTS", "488 GTB", "488 Pista", "F8 Tributo", "F8 Spider", "SF90 Stradale", "SF90 Spider", "812 Superfast", "812 Competizione", "12Cilindri", "Roma", "Portofino M", "Purosangue", "Amalfi", "LaFerrari"],
  Ford: ["GT"],
  "Gordon Murray Automotive": ["T.50", "T.33"],
  KTM: ["X-Bow GT", "X-Bow GT-XR"],
  Koenigsegg: ["Agera", "Regera", "Jesko", "Gemera", "CC850"],
  Lamborghini: ["Huracán STO", "Huracán Sterrato", "Aventador", "Aventador SV", "Aventador SVJ", "Revuelto", "Temerario", "Urus SE Performante"],
  Maserati: ["MC12", "MC20"],
  McLaren: ["570S", "600LT", "720S", "750S", "765LT", "Artura", "GT", "GTS", "Senna", "Elva", "W1", "P1"],
  "Mercedes-AMG": ["GT 63 S E Performance", "GT Black Series", "GT R", "GT R Pro", "AMG ONE"],
  Pagani: ["Zonda", "Huayra", "Utopia"],
  Pininfarina: ["Battista"],
  Porsche: ["718 Cayman GT4 RS", "718 Spyder RS", "911 Turbo", "911 Turbo S", "911 GT3", "911 GT3 RS", "911 GT2 RS", "911 Dakar", "911 S/T", "Taycan Turbo GT", "Cayenne Turbo GT"],
  Rimac: ["Nevera"],
  "RUF Automobile": ["CTR", "SCR", "Rodeo"],
  "W Motors": ["Lykan HyperSport", "Fenyr SuperSport"],
  Zenvo: ["TSR-S", "Aurora"],
};

export function isManufacturer(name: string): name is Manufacturer {
  return (MANUFACTURERS as readonly string[]).includes(name);
}

export function modelsFor(manufacturer: string): readonly string[] {
  return isManufacturer(manufacturer) ? MODELS[manufacturer] : [];
}

/** True when the manufacturer/model is an exact catalogue entry. */
export function isListedVehicle(manufacturer: string, model: string): boolean {
  return modelsFor(manufacturer).includes(model);
}

/** Model years offered in the form: newest first. Classics can go back to 1900. */
export function modelYears(now = new Date()): number[] {
  const max = now.getFullYear() + 1;
  const years: number[] = [];
  for (let y = max; y >= 1900; y--) years.push(y);
  return years;
}

export const MIN_MODEL_YEAR = 1900;
