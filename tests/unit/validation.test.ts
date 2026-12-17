import { describe, expect, it } from "vitest";
import { applicationSchema, normalizeInstagram, normalizePhone, resolveVehicle } from "@/lib/validation";
import { OTHER, UNLISTED, isListedVehicle, MANUFACTURERS, MODELS } from "@/lib/vehicles";

const base = {
  submissionKey: "6f1c3c3e-6a7b-4d8e-9f00-1a2b3c4d5e6f",
  fullName: "Test Person",
  instagram: "@Test.Person",
  email: "TEST@example.com ",
  whatsapp: "+971 50 123 4567",
  nationality: "AE",
  manufacturer: "Porsche",
  model: "911 GT3",
  modelYear: 2023,
  photoPath: "incoming/6f1c3c3e-6a7b-4d8e-9f00-1a2b3c4d5e6f.jpg",
  documents: {
    carFront: "incoming/00000000-0000-4000-8000-000000000001.jpg",
    carRear: "incoming/00000000-0000-4000-8000-000000000002.jpg",
    mulkiyaFront: "incoming/00000000-0000-4000-8000-000000000003.png",
    mulkiyaBack: "incoming/00000000-0000-4000-8000-000000000004.png",
    licenceFront: "incoming/00000000-0000-4000-8000-000000000005.heic",
    licenceBack: "incoming/00000000-0000-4000-8000-000000000006.jpg",
  },
  referralSource: "Instagram",
  acceptRules: true,
  acceptPrivacy: true,
  marketingOptIn: false,
  website: "",
  startedAt: Date.now() - 10_000,
};

describe("normalisers", () => {
  it("normalises Instagram handles and URLs", () => {
    expect(normalizeInstagram("@CarClub.777")).toBe("carclub.777");
    expect(normalizeInstagram("https://www.instagram.com/carclub_ae/?igsh=x")).toBe("carclub_ae");
  });
  it("normalises phone numbers", () => {
    expect(normalizePhone("00971 (50) 123-4567")).toBe("+971501234567");
    expect(normalizePhone("+44 7700 900123")).toBe("+447700900123");
  });
  it("adds +971 to UAE mobile numbers written locally", () => {
    expect(normalizePhone("050 123 4567")).toBe("+971501234567");
    expect(normalizePhone("55 123 4567")).toBe("+971551234567");
    expect(normalizePhone("+971 050 123 4567")).toBe("+971501234567");
  });
});

describe("applicationSchema", () => {
  it("accepts a complete application and normalises fields", () => {
    const r = applicationSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.instagram).toBe("test.person");
      expect(r.data.email).toBe("test@example.com");
      expect(r.data.whatsapp).toBe("+971501234567");
    }
  });
  it("requires both consents", () => {
    const r = applicationSchema.safeParse({ ...base, acceptRules: false, acceptPrivacy: false });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toContain("acceptRules");
    expect(paths).toContain("acceptPrivacy");
  });
  it("accepts UAE numbers without country code, rejects other local numbers", () => {
    expect(applicationSchema.safeParse({ ...base, whatsapp: "0501234567" }).success).toBe(true);
    expect(applicationSchema.safeParse({ ...base, whatsapp: "07700900123" }).success).toBe(false);
  });
  it("rejects photo paths outside the incoming folder (path traversal)", () => {
    expect(applicationSchema.safeParse({ ...base, photoPath: "../site-media/x.jpg" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, photoPath: "incoming/abc.exe" }).success).toBe(false);
  });
  it("resolves a listed vehicle without flags", () => {
    const r = applicationSchema.safeParse(base);
    expect(r.success && resolveVehicle(r.data)).toEqual({ manufacturer: "Porsche", model: "911 GT3", notListed: false, otherVehicle: false });
  });
  it("requires a typed model when 'My model isn't listed' is chosen, and flags it", () => {
    expect(applicationSchema.safeParse({ ...base, model: UNLISTED }).success).toBe(false);
    const ok = applicationSchema.safeParse({ ...base, model: UNLISTED, modelOther: "911 Sport Classic" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(resolveVehicle(ok.data)).toEqual({ manufacturer: "Porsche", model: "911 Sport Classic", notListed: true, otherVehicle: false });
  });
  it("supports Other / classic vehicles with year, notes and manual review", () => {
    expect(applicationSchema.safeParse({ ...base, manufacturer: OTHER, model: "" }).success).toBe(false);
    const r = applicationSchema.safeParse({ ...base, manufacturer: OTHER, manufacturerOther: "Mercedes-Benz", model: "", modelOther: "300 SL Gullwing", modelYear: 1955, vehicleNotes: "Restored in 2019." });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(resolveVehicle(r.data)).toEqual({ manufacturer: "Mercedes-Benz", model: "300 SL Gullwing", notListed: true, otherVehicle: true });
      expect(r.data.vehicleNotes).toBe("Restored in 2019.");
    }
  });
  it("accepts pre-1950 classics but not impossible years", () => {
    expect(applicationSchema.safeParse({ ...base, manufacturer: OTHER, manufacturerOther: "Bugatti", modelOther: "Type 35", modelYear: 1926 }).success).toBe(true);
    expect(applicationSchema.safeParse({ ...base, modelYear: 1899 }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, modelYear: new Date().getFullYear() + 2 }).success).toBe(false);
  });
  it("rejects manufacturers that are not approved, and models from another manufacturer", () => {
    expect(applicationSchema.safeParse({ ...base, manufacturer: "Nissan", model: "GT-R" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, model: "Huracán" }).success).toBe(false);
  });
});

describe("catalogue", () => {
  it("lists exactly the approved manufacturers, in the approved order", () => {
    expect(MANUFACTURERS).toEqual([
      "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Brabus", "Bugatti", "Dallara", "De Tomaso", "Ferrari",
      "Ford", "Gordon Murray Automotive", "KTM", "Koenigsegg", "Lamborghini", "Maserati", "McLaren", "Mercedes-AMG",
      "Pagani", "Pininfarina", "Porsche", "Rimac", "RUF Automobile", "W Motors", "Zenvo",
    ]);
    for (const removed of ["Abarth", "Jaguar", "Land Rover", "Lotus", "Maybach", "Rolls-Royce", "Nissan"]) {
      expect(MANUFACTURERS).not.toContain(removed);
    }
  });
  it("lists exactly the approved models, with no extra trims", () => {
    expect(MODELS.BMW).toEqual(["M2 CS", "M3 CS", "M4 CS", "M4 CSL", "M4 GTS", "M5 CS"]);
    expect(MODELS.Audi).toEqual(["R8", "RS e-tron GT"]);
    expect(MODELS.Ford).toEqual(["GT"]);
    expect(MODELS.Maserati).toEqual(["MC12", "MC20"]);
    expect(MODELS["Mercedes-AMG"]).toEqual(["GT 63 S E Performance", "GT Black Series", "GT R", "GT R Pro", "AMG ONE"]);
    expect(MODELS.Ferrari).toHaveLength(16);
    expect(MODELS.McLaren).toHaveLength(12);
    expect(MODELS.Porsche).toHaveLength(11);
    expect(Object.values(MODELS).flat()).toHaveLength(109);
  });
  it("rejects vehicles that were removed from the catalogue, but still takes them for manual review", () => {
    expect(applicationSchema.safeParse({ ...base, manufacturer: "BMW", model: "M3" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, manufacturer: "Abarth", model: "595" }).success).toBe(false);
    const unlisted = applicationSchema.safeParse({ ...base, manufacturer: "BMW", model: UNLISTED, modelOther: "M3" });
    expect(unlisted.success && resolveVehicle(unlisted.data)).toMatchObject({ manufacturer: "BMW", model: "M3", notListed: true });
    const other = applicationSchema.safeParse({ ...base, manufacturer: OTHER, manufacturerOther: "Jaguar", model: "", modelOther: "F-Type R" });
    expect(other.success && resolveVehicle(other.data)).toMatchObject({ manufacturer: "Jaguar", notListed: true, otherVehicle: true });
  });
  it("has a model list for every manufacturer", () => {
    for (const m of MANUFACTURERS) expect(MODELS[m].length).toBeGreaterThan(0);
  });
  it("only lists catalogue models as listed", () => {
    expect(isListedVehicle("Porsche", "911 GT3")).toBe(true);
    expect(isListedVehicle("Porsche", "Mustang")).toBe(false);
  });
});

describe("nationality, documents and referral", () => {
  it("requires a known nationality code", () => {
    expect(applicationSchema.safeParse({ ...base, nationality: "" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, nationality: "ZZ" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, nationality: "GB" }).success).toBe(true);
  });
  it("requires all six verification photos, each a separate upload", () => {
    const { licenceBack: _drop, ...five } = base.documents;
    void _drop;
    expect(applicationSchema.safeParse({ ...base, documents: five }).success).toBe(false);
    const reused = { ...base.documents, carRear: base.documents.carFront };
    expect(applicationSchema.safeParse({ ...base, documents: reused }).success).toBe(false);
    const fakePath = { ...base.documents, mulkiyaFront: "elsewhere/../secret.jpg" };
    expect(applicationSchema.safeParse({ ...base, documents: fakePath }).success).toBe(false);
  });
  it("requires how the applicant heard about the club", () => {
    expect(applicationSchema.safeParse({ ...base, referralSource: "" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, referralSource: undefined }).success).toBe(false);
  });
});
