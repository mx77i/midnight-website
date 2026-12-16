import { describe, expect, it } from "vitest";
import { sniffImage } from "@/lib/files";
import { csvCell, toCsv } from "@/lib/csv";
import { generateReference } from "@/lib/reference";
import { escapeHtml, infoRequestedEmail } from "@/lib/email/templates";
import { fromDubaiLocalInput, toDubaiLocalInput } from "@/lib/format";

describe("sniffImage", () => {
  it("detects JPEG, PNG, HEIC and rejects others", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    const heic = new Uint8Array([0, 0, 0, 0x18, ...Buffer.from("ftypheic")]);
    expect(sniffImage(heic)).toBe("image/heic");
    expect(sniffImage(new Uint8Array(Buffer.from("<svg onload=alert(1)>")))).toBeNull();
    expect(sniffImage(new Uint8Array(Buffer.from("MZ\x90\x00")))).toBeNull();
  });
});

describe("csv", () => {
  it("neutralises spreadsheet formulas but keeps phone numbers", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("+971501234567")).toBe("+971501234567");
    expect(csvCell("@sum")).toBe("'@sum");
    expect(toCsv(["a"], [["x,y"]])).toBe('a\r\n"x,y"\r\n');
  });
});

describe("references", () => {
  it("match the database constraint", () => {
    for (let i = 0; i < 200; i++) expect(generateReference()).toMatch(/^MAC-\d{4}-[A-Z0-9]{6}$/);
  });
});

describe("emails", () => {
  it("escape user content", () => {
    expect(escapeHtml("<script>")).toBe("&lt;script&gt;");
    const e = infoRequestedEmail({ fullName: "<b>X</b>", reference: "MAC-2026-ABCDEF", message: "<img src=x>" });
    expect(e.html).not.toContain("<img src=x>");
    expect(e.html).not.toContain("<b>X</b>");
  });
});

describe("Dubai time", () => {
  it("round-trips datetime-local values in GST", () => {
    const iso = fromDubaiLocalInput("2027-01-15T06:30");
    expect(iso).toBe("2027-01-15T02:30:00.000Z");
    expect(toDubaiLocalInput(iso)).toBe("2027-01-15T06:30");
  });
});
