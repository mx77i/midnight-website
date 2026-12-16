/** Identify an image by its magic bytes. Never trust the client-declared MIME type. */
export type SniffedImage = "image/jpeg" | "image/png" | "image/heic" | "image/webp" | null;

export function sniffImage(bytes: Uint8Array): SniffedImage {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) return "image/png";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "image/webp";
  // ISO-BMFF: bytes 4..8 == "ftyp", brand at 8..12
  if (bytes.length >= 12) {
    const ftyp = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (ftyp === "ftyp") {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      if (["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"].includes(brand)) return "image/heic";
    }
  }
  return null;
}

export const EXTENSION_FOR: Record<string, "jpg" | "png" | "heic"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/heic": "heic",
  "image/heif": "heic",
};

/** Map a declared photo type to the family we expect the bytes to match. */
export function sameFamily(declared: string, sniffed: SniffedImage) {
  if (!sniffed) return false;
  if (declared === "image/heif" || declared === "image/heic") return sniffed === "image/heic";
  return declared === sniffed;
}
