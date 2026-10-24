"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { getCountryList, searchCountries, type Country } from "@/lib/countries";
import { inputClass, Label, Messages } from "./Field";

type Props = {
  defaultCountry?: string;
  defaultNumber?: string;
  error?: string;
};

// Country-code picker + national number. Pick the code by scrolling, by typing the country name
// ("ger"), or by typing the calling code ("44"). The server turns the pair into +<code><number>.
export default function PhoneField({ defaultCountry, defaultNumber, error }: Props) {
  const countries = useMemo(getCountryList, []);
  const uid = useId();
  const listId = `${uid}-list`;
  const optionId = (iso: string) => `${uid}-opt-${iso}`;

  const [selected, setSelected] = useState<Country | null>(
    () => countries.find((c) => c.iso === defaultCountry) ?? null
  );
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const touched = useRef(Boolean(defaultCountry));

  const results = useMemo(() => searchCountries(countries, query), [countries, query]);

  // Suggest the country from the browser's language (en-GB -> United Kingdom) until they choose one.
  useEffect(() => {
    if (touched.current) return;
    for (const lang of navigator.languages ?? [navigator.language]) {
      try {
        const region = new Intl.Locale(lang).region;
        const match = countries.find((c) => c.iso === region);
        if (match) {
          setSelected(match);
          return;
        }
      } catch {
        // unrecognized locale; try the next one
      }
    }
  }, [countries]);

  // Close when clicking or tapping anywhere outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Keep the highlighted option in view while arrowing through the list.
  useEffect(() => {
    if (!open) return;
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open, results]);

  function openList() {
    setQuery("");
    const i = selected ? countries.findIndex((c) => c.iso === selected.iso) : 0;
    setActive(Math.max(i, 0));
    setOpen(true);
    // wait for the popup to mount, then focus the search box
    requestAnimationFrame(() => searchRef.current?.focus());
  }

  function choose(country: Country) {
    touched.current = true;
    setSelected(country);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onSearchKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(results.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) choose(results[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div>
      <Label id="phone">Phone number</Label>
      <div ref={wrapRef} className="relative mt-1.5 flex gap-2">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => (open ? setOpen(false) : openList())}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={selected ? `Country code: ${selected.name}, plus ${selected.dial}. Change` : "Choose country code"}
          className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-base transition-colors duration-200 hover:bg-canvas ${
            error && !selected ? "border-2 border-deep-ink" : "border border-black"
          }`}
        >
          {selected ? (
            <>
              <span className="text-[13px] font-medium text-slate">{selected.iso}</span>
              <span className="font-medium">+{selected.dial}</span>
            </>
          ) : (
            <span className="text-slate">Code</span>
          )}
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#130e30" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
            <path d="M2 4.5l4 4 4-4" />
          </svg>
        </button>

        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          maxLength={30}
          defaultValue={defaultNumber}
          aria-invalid={error ? true : undefined}
          aria-describedby={`phone-${error ? "error" : "hint"}`}
          className={`${inputClass(error)} min-w-0 flex-1`}
        />
        <input type="hidden" name="phoneCountry" value={selected?.iso ?? ""} />

        {open && (
          <div className="absolute left-0 top-full z-20 mt-2 w-full rounded-3xl border-2 border-deep-ink bg-white p-3 sm:w-[22rem]">
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={results[active] ? optionId(results[active].iso) : undefined}
              aria-label="Search countries by name or code"
              placeholder="Search country or code"
              autoComplete="off"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onSearchKey}
              className="min-h-11 w-full rounded-full border border-black bg-canvas px-4 text-base text-deep-ink placeholder:text-slate"
            />
            <ul ref={listRef} id={listId} role="listbox" aria-label="Country codes" className="mt-2 max-h-64 overflow-y-auto overscroll-contain">
              {results.map((c, i) => (
                <li
                  key={c.iso}
                  id={optionId(c.iso)}
                  role="option"
                  aria-selected={selected?.iso === c.iso}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(c)}
                  className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-full px-4 py-2 text-[15px] ${
                    i === active ? "bg-hi-yellow" : ""
                  }`}
                >
                  <span className={selected?.iso === c.iso ? "font-medium" : ""}>
                    {c.name}
                    {selected?.iso === c.iso && <span className="sr-only"> (selected)</span>}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">+{c.dial}</span>
                </li>
              ))}
            </ul>
            {results.length === 0 && (
              <p role="status" className="px-4 py-3 text-[15px] text-slate">
                No country matches “{query.trim()}”.
              </p>
            )}
          </div>
        )}
      </div>
      <Messages id="phone" hint="Choose your country code, then type your number." error={error} />
    </div>
  );
}
