const TZ = "Asia/Dubai";

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ }).format(new Date(iso));
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ,
  }).format(new Date(iso));
}

export function formatEventDate(iso: string) {
  const d = new Date(iso);
  return {
    weekday: new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: TZ }).format(d),
    date: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(d),
    time: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(d),
  };
}

/** Value for <input type="datetime-local"> in Dubai time. */
export function toDubaiLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TZ,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** Parse a datetime-local value entered in Dubai time (UTC+4, no DST). */
export function fromDubaiLocalInput(v: string | null | undefined) {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  return new Date(`${v}:00+04:00`).toISOString();
}

export function instagramUrl(handle: string) {
  return `https://instagram.com/${encodeURIComponent(handle)}`;
}

export function whatsappUrl(phone: string) {
  return `https://wa.me/${phone.replace(/[^\d]/g, "")}`;
}
