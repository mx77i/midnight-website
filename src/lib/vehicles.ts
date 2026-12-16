/**
 * 777 Car Club — vehicle catalogue (single source of truth).
 *
 * MANUFACTURERS is the approved list from the 777 brief and must not change without approval.
 *
 * MODELS is PROVISIONAL. The approved model catalogue is being finalised separately; until then
 * each manufacturer lists a short set of well-known current and recent models so the selector is
 * useful. Listing a model here does NOT make it eligible: every application is reviewed by an
 * administrator. Anything not listed is entered by hand and flagged for manual review.
 *
 * To update the catalogue, edit MODELS below (keep names as owners would write them).
 * The form, server validation and admin "Not in catalogue" flag all read from this file.
 */

export const CATALOGUE_STATUS: "provisional" | "approved" = "provisional";

/** Approved manufacturers, alphabetical (brief, Dec 2026). */
export const MANUFACTURERS = [
  "Abarth",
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
  "Gordon Murray Automotive",
  "Jaguar",
  "KTM",
  "Koenigsegg",
  "Lamborghini",
  "Land Rover",
  "Lotus",
  "Maserati",
  "Maybach",
  "McLaren",
  "Mercedes-AMG",
  "Pagani",
  "Pininfarina",
  "Porsche",
  "Rimac",
  "Rolls-Royce",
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

/** PROVISIONAL model lists — see the note at the top of this file. */
export const MODELS: Record<Manufacturer, string[]> = {
  Abarth: ["595", "595 Competizione", "695", "124 Spider", "500e"],
  "Alfa Romeo": ["Giulia Quadrifoglio", "Stelvio Quadrifoglio", "4C", "8C Competizione", "33 Stradale"],
  "Aston Martin": ["Vantage", "DB11", "DB12", "DBS", "DBX", "DBX707", "Vanquish", "Valhalla", "Valkyrie"],
  Audi: ["R8", "RS 3", "RS 4 Avant", "RS 5", "RS 6 Avant", "RS 7", "RS e-tron GT", "RS Q8", "TT RS"],
  Bentley: ["Continental GT", "Continental GTC", "Flying Spur", "Bentayga", "Batur"],
  BMW: ["M2", "M3", "M3 Touring", "M4", "M5", "M5 Touring", "M8", "X5 M", "X6 M", "XM", "M3 CSL", "M4 CSL"],
  Brabus: ["Brabus 800", "Brabus 900", "Rocket 900", "Brabus G-Class", "Brabus 1000"],
  Bugatti: ["Veyron", "Chiron", "Chiron Sport", "Chiron Super Sport", "Divo", "Tourbillon"],
  Dallara: ["Stradale"],
  "De Tomaso": ["Pantera", "Mangusta", "P72"],
  Ferrari: ["296 GTB", "296 GTS", "488 GTB", "488 Pista", "F8 Tributo", "F8 Spider", "SF90 Stradale", "SF90 Spider", "812 Superfast", "812 Competizione", "12Cilindri", "Roma", "Portofino M", "Purosangue", "Amalfi", "LaFerrari"],
  "Gordon Murray Automotive": ["T.50", "T.33"],
  Jaguar: ["F-Type R", "F-Type SVR", "XE SV Project 8", "XKR-S"],
  KTM: ["X-Bow GT", "X-Bow GTX", "X-Bow GT-XR"],
  Koenigsegg: ["Agera", "Regera", "Jesko", "Gemera", "CC850"],
  Lamborghini: ["Huracán", "Huracán STO", "Huracán Sterrato", "Aventador", "Aventador SVJ", "Revuelto", "Temerario", "Urus"],
  "Land Rover": ["Range Rover", "Range Rover Sport", "Range Rover Sport SV", "Defender", "Defender OCTA"],
  Lotus: ["Emira", "Evora", "Exige", "Elise", "Eletre", "Emeya", "Evija"],
  Maserati: ["MC20", "MCPura", "GranTurismo", "GranCabrio", "Grecale Trofeo", "Levante Trofeo"],
  Maybach: ["S-Class", "GLS", "SL", "EQS SUV"],
  McLaren: ["570S", "600LT", "720S", "750S", "765LT", "Artura", "GT", "GTS", "Senna", "Elva", "W1"],
  "Mercedes-AMG": ["A 45 S", "C 63", "E 63", "CLS 53", "G 63", "GLE 63", "GT 63", "GT 63 S E Performance", "GT Black Series", "SL 63", "S 63", "One"],
  Pagani: ["Zonda", "Huayra", "Utopia"],
  Pininfarina: ["Battista"],
  Porsche: ["718 Cayman GT4 RS", "718 Spyder RS", "911 Carrera", "911 Carrera GTS", "911 Turbo S", "911 GT3", "911 GT3 RS", "911 GT2 RS", "911 Dakar", "911 S/T", "Taycan Turbo GT", "Cayenne Turbo GT", "Panamera Turbo"],
  Rimac: ["Nevera"],
  "Rolls-Royce": ["Ghost", "Phantom", "Cullinan", "Spectre", "Wraith", "Dawn"],
  "RUF Automobile": ["CTR", "SCR", "Rodeo"],
  "W Motors": ["Lykan HyperSport", "Fenyr SuperSport"],
  Zenvo: ["TSR-S", "Aurora"],
};

export function isManufacturer(name: string): name is Manufacturer {
  return (MANUFACTURERS as readonly string[]).includes(name);
}

export function modelsFor(manufacturer: string): string[] {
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
