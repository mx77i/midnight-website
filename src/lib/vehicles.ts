/**
 * Practical vehicle catalogue for the application form.
 * This is a convenience list, NOT an eligibility rule: anything not listed can be entered
 * manually and is flagged for manual review. The administrator always decides.
 *
 * To add a model, append it to the relevant list. Keep names as owners would write them.
 */

export type VehicleType = "car" | "motorcycle";

export const OTHER = "__other__";

export const CAR_CATALOGUE: Record<string, string[]> = {
  "Aston Martin": ["DB11", "DB12", "DBS", "DBX", "DBX707", "Vantage", "Valhalla", "Valkyrie"],
  Audi: ["R8", "RS 3", "RS 4 Avant", "RS 5", "RS 6 Avant", "RS 7", "RS e-tron GT", "RS Q3", "RS Q8", "S3", "S4", "S5", "S6", "S7", "S8", "SQ5", "SQ7", "SQ8", "TT RS"],
  Bentley: ["Bentayga", "Continental GT", "Continental GTC", "Flying Spur"],
  BMW: ["M2", "M3", "M3 Touring", "M4", "M5", "M5 Touring", "M8", "X3 M", "X4 M", "X5 M", "X6 M", "XM", "i4 M50", "i7 M70", "M135i", "M240i", "M340i", "M440i", "M550i", "M760e"],
  Bugatti: ["Chiron", "Veyron", "Tourbillon"],
  Ferrari: ["12Cilindri", "296 GTB", "296 GTS", "488", "812", "F8 Tributo", "F8 Spider", "Portofino", "Purosangue", "Roma", "SF90 Stradale", "SF90 Spider", "Amalfi", "849 Testarossa"],
  Lamborghini: ["Aventador", "Huracán", "Revuelto", "Temerario", "Urus"],
  Lotus: ["Emira", "Eletre", "Emeya", "Evora", "Exige", "Elise", "Evija"],
  Maserati: ["GranTurismo", "GranCabrio", "Grecale", "Levante", "MC20", "MCPura", "Quattroporte"],
  McLaren: ["540C", "570S", "600LT", "650S", "720S", "750S", "765LT", "Artura", "GT", "GTS", "Senna", "Elva"],
  "Mercedes-AMG": ["A 45 S", "C 43", "C 63", "CLE 53", "CLS 53", "E 53", "E 63", "G 63", "GLC 63", "GLE 53", "GLE 63", "GLS 63", "GT 43", "GT 53", "GT 63", "GT Black Series", "SL 55", "SL 63", "S 63", "One"],
  "Mercedes-Benz": ["S-Class", "S-Class Coupé", "G-Class", "Maybach S-Class", "Maybach GLS", "SL"],
  Porsche: ["718 Boxster", "718 Cayman", "718 Cayman GT4", "718 Spyder", "911 Carrera", "911 Carrera GTS", "911 Turbo", "911 Turbo S", "911 GT3", "911 GT3 RS", "911 GT2 RS", "911 Dakar", "911 S/T", "Cayenne", "Macan", "Panamera", "Taycan"],
  "Rolls-Royce": ["Cullinan", "Ghost", "Phantom", "Spectre", "Wraith", "Dawn"],
  Alpine: ["A110", "A110 S", "A110 R"],
  "Alfa Romeo": ["Giulia Quadrifoglio", "Stelvio Quadrifoglio", "33 Stradale"],
  Volkswagen: ["Golf R", "Golf GTI Clubsport", "Arteon R"],
  "Nissan (GT-R only)": ["GT-R", "GT-R NISMO", "GT-R T-spec", "GT-R Premium"],
};

export const MOTORCYCLE_CATALOGUE: Record<string, string[]> = {
  Aprilia: ["RS 457", "RS 660", "RSV4", "RSV4 Factory", "Tuono 660", "Tuono V4"],
  "BMW Motorrad": ["S 1000 R", "S 1000 RR", "M 1000 R", "M 1000 RR", "M 1000 XR", "R 1300 GS", "R 1300 R", "R nineT", "K 1600"],
  Ducati: ["Diavel V4", "Hypermotard", "Monster", "Multistrada V4", "Panigale V2", "Panigale V4", "Panigale V4 R", "Scrambler", "Streetfighter V2", "Streetfighter V4", "SuperSport 950", "XDiavel"],
  KTM: ["390 Duke", "890 Duke R", "990 Duke", "1290 Super Duke R", "1390 Super Duke R", "RC 8C", "1290 Super Adventure"],
  "MV Agusta": ["Brutale", "Dragster", "F3", "Rush", "Superveloce", "Enduro Veloce"],
  Triumph: ["Daytona 660", "Speed Triple 1200", "Street Triple 765", "Trident 660", "Rocket 3", "Speed Twin", "Tiger 1200"],
};

export const MANUFACTURERS: Record<VehicleType, string[]> = {
  car: Object.keys(CAR_CATALOGUE).sort((a, b) => a.localeCompare(b)),
  motorcycle: Object.keys(MOTORCYCLE_CATALOGUE).sort((a, b) => a.localeCompare(b)),
};

export function modelsFor(type: VehicleType, manufacturer: string): string[] {
  const catalogue = type === "car" ? CAR_CATALOGUE : MOTORCYCLE_CATALOGUE;
  return catalogue[manufacturer] ?? [];
}

/** True when the chosen manufacturer/model is not an exact catalogue entry. */
export function isListedVehicle(type: VehicleType, manufacturer: string, model: string): boolean {
  return modelsFor(type, manufacturer).includes(model);
}

export function modelYears(now = new Date()): number[] {
  const max = now.getFullYear() + 1;
  const years: number[] = [];
  for (let y = max; y >= 1960; y--) years.push(y);
  return years;
}

/** Strip the eligibility hint we show in the dropdown, e.g. "Nissan (GT-R only)" -> "Nissan". */
export function displayManufacturer(name: string) {
  return name.replace(/\s*\(.*\)\s*$/, "");
}
