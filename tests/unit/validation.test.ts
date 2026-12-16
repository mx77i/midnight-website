import { describe, expect, it } from "vitest";
import { applicationSchema, normalizeInstagram, normalizePhone, resolveVehicle } from "@/lib/validation";
import { OTHER, isListedVehicle, MANUFACTURERS } from "@/lib/vehicles";

const base = {
  submissionKey: "6f1c3c3e-6a7b-4d8e-9f00-1a2b3c4d5e6f",
  fullName: "Test Person",
  instagram: "@Test.Person",
  email: "TEST@example.com ",
  whatsapp: "+971 50 123 4567",
  vehicleType: "car",
  manufacturer: "Porsche",
  model: "911 GT3",
  modelYear: 2023,
  photoPath: "incoming/6f1c3c3e-6a7b-4d8e-9f00-1a2b3c4d5e6f.jpg",
  acceptRules: true,
  acceptPrivacy: true,
  marketingOptIn: false,
  website: "",
  startedAt: Date.now() - 10_000,
};

describe("normalisers", () => {
  it("normalises Instagram handles and URLs", () => {
    expect(normalizeInstagram("@Midnight.Club")).toBe("midnight.club");
    expect(normalizeInstagram("https://www.instagram.com/midnight_ae/?igsh=x")).toBe("midnight_ae");
  });
  it("normalises phone numbers", () => {
    expect(normalizePhone("00971 (50) 123-4567")).toBe("+971501234567");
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
  it("rejects phone numbers without country code", () => {
    expect(applicationSchema.safeParse({ ...base, whatsapp: "0501234567" }).success).toBe(false);
  });
  it("rejects photo paths outside the incoming folder (path traversal)", () => {
    expect(applicationSchema.safeParse({ ...base, photoPath: "../site-media/x.jpg" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...base, photoPath: "incoming/abc.exe" }).success).toBe(false);
  });
  it("requires a free-text model when 'not listed' is chosen", () => {
    expect(applicationSchema.safeParse({ ...base, model: OTHER }).success).toBe(false);
    const ok = applicationSchema.safeParse({ ...base, model: OTHER, modelOther: "911 Sport Classic" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(resolveVehicle(ok.data)).toEqual({ manufacturer: "Porsche", model: "911 Sport Classic", notListed: true });
  });
  it("supports an unlisted manufacturer and flags it", () => {
    const r = applicationSchema.safeParse({ ...base, manufacturer: OTHER, manufacturerOther: "Pagani", model: OTHER, modelOther: "Huayra" });
    expect(r.success).toBe(true);
    if (r.success) expect(resolveVehicle(r.data).notListed).toBe(true);
  });
  it("rejects a manufacturer of the wrong vehicle type", () => {
    expect(applicationSchema.safeParse({ ...base, vehicleType: "motorcycle" }).success).toBe(false);
  });
  it("strips the GT-R hint from the stored manufacturer", () => {
    const r = applicationSchema.safeParse({ ...base, manufacturer: "Nissan (GT-R only)", model: "GT-R NISMO" });
    expect(r.success && resolveVehicle(r.data)).toEqual({ manufacturer: "Nissan", model: "GT-R NISMO", notListed: false });
  });
});

describe("catalogue", () => {
  it("separates cars and motorcycles", () => {
    expect(MANUFACTURERS.car).toContain("Ferrari");
    expect(MANUFACTURERS.motorcycle).toContain("Ducati");
    expect(MANUFACTURERS.car).not.toContain("Ducati");
  });
  it("only lists catalogue models as listed", () => {
    expect(isListedVehicle("car", "Porsche", "911 GT3")).toBe(true);
    expect(isListedVehicle("car", "Porsche", "Mustang")).toBe(false);
  });
});
