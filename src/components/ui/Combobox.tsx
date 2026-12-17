"use client";
import { Combobox as HCombobox, ComboboxButton, ComboboxInput, ComboboxOption, ComboboxOptions } from "@headlessui/react";
import { useMemo, useState, type ReactNode } from "react";
import { CheckIcon, ChevronDown } from "@/components/ui/Icons";
import { controlClass } from "@/components/ui/Field";

export type ComboOption = { value: string; label: string };

/**
 * Searchable, accessible select built on Headless UI's Combobox (WAI-ARIA combobox pattern:
 * arrow keys, Home/End, Enter, Escape, typeahead filtering, screen-reader announcements).
 * `pinned` options sit below a divider and always stay visible, e.g. "Other / classic vehicle".
 */
export function Combobox({
  id,
  name,
  value,
  onChange,
  options,
  pinned = [],
  placeholder = "Select",
  disabled = false,
  invalid = false,
  describedBy,
  emptyText = "No matches.",
  inputMode,
  icon,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboOption[];
  pinned?: ComboOption[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  emptyText?: string;
  inputMode?: "text" | "numeric";
  /** Optional decoration per option (e.g. a flag), also shown inside the input for the selection. */
  icon?: (value: string) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const all = useMemo(() => [...options, ...pinned], [options, pinned]);
  const selected = all.find((o) => o.value === value) ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
    if (!q) return options;
    const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
    // Prefix matches first, then anywhere in the name.
    const starts = options.filter((o) => norm(o.label).startsWith(q) || norm(o.label).split(/[\s-]/).some((w) => w.startsWith(q)));
    const rest = options.filter((o) => !starts.includes(o) && norm(o.label).includes(q));
    return [...starts, ...rest];
  }, [options, query]);

  const optionClass =
    "group flex min-h-11 cursor-pointer select-none items-center justify-between gap-3 rounded-[0.3rem] px-3 py-2 text-body text-ivory-dim " +
    "data-[focus]:bg-ink-4 data-[focus]:text-ivory data-[selected]:text-ivory";

  return (
    <HCombobox value={selected} by="value" onChange={(o: ComboOption | null) => onChange(o?.value ?? "")} onClose={() => setQuery("")} disabled={disabled} immediate name={name}>
      <div className="relative">
        {icon && selected && !query && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center">{icon(selected.value)}</span>
        )}
        <ComboboxInput
          id={id}
          className={`${controlClass} pr-11 ${icon && selected && !query ? "pl-12" : ""}`}
          displayValue={(o: ComboOption | null) => o?.label ?? ""}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          inputMode={inputMode}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        />
        <ComboboxButton aria-label="Show options" className="group absolute inset-y-0 right-0 flex w-11 items-center justify-center text-mute hover:text-ivory disabled:opacity-50">
          <ChevronDown className="size-4 transition-transform duration-200 group-data-[open]:rotate-180" />
        </ComboboxButton>
      </div>
      <ComboboxOptions
        anchor={{ to: "bottom start", gap: 6, padding: 12 }}
        modal={false}
        transition
        className="combo-options z-50 max-h-[min(22rem,var(--anchor-max-height))] w-[var(--input-width)] overflow-y-auto overscroll-contain rounded-[var(--radius-panel)] border border-line-strong bg-ink-2 p-1.5 shadow-[0_24px_48px_-16px_rgb(0_0_0/0.7)] [--anchor-max-height:22rem] empty:invisible"
      >
        {filtered.map((o) => (
          <ComboboxOption key={o.value} value={o} className={optionClass}>
            <span className="flex min-w-0 items-center gap-3">
              {icon && <span aria-hidden="true" className="flex shrink-0">{icon(o.value)}</span>}
              <span className="truncate">{o.label}</span>
            </span>
            <CheckIcon className="size-4 text-gold opacity-0 group-data-[selected]:opacity-100" />
          </ComboboxOption>
        ))}
        {filtered.length === 0 && query && <p className="px-3 py-3 text-sm text-mute">{emptyText}</p>}
        {pinned.length > 0 && (
          <div className="mt-1.5 border-t border-line pt-1.5" role="presentation">
            {pinned.map((o) => (
              <ComboboxOption key={o.value} value={o} className={`${optionClass} font-medium text-gold data-[focus]:text-gold`}>
                <span className="truncate">{o.label}</span>
                <CheckIcon className="size-4 text-gold opacity-0 group-data-[selected]:opacity-100" />
              </ComboboxOption>
            ))}
          </div>
        )}
      </ComboboxOptions>
    </HCombobox>
  );
}
