export const EVENT_CATEGORIES = [
  { value: "drive", label: "Drive" },
  { value: "meet", label: "Meet" },
  { value: "private_event", label: "Private event" },
  { value: "collaboration", label: "Collaboration" },
  { value: "automotive_experience", label: "Automotive experience" },
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number]["value"];

export function categoryLabel(value: string | null | undefined) {
  return EVENT_CATEGORIES.find((c) => c.value === value)?.label ?? null;
}
