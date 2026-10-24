import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js/min";

export type Country = { iso: CountryCode; name: string; dial: string };

let cached: Country[] | null = null;

// Every country and territory with its calling code, sorted by English name.
export function getCountryList(): Country[] {
  if (cached) return cached;
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  cached = getCountries()
    .map((iso) => ({ iso, name: names.of(iso) ?? iso, dial: getCountryCallingCode(iso) }))
    .filter((c) => c.name !== c.iso)
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
  return cached;
}

// Everyday names people type that aren't in the official list.
const ALIASES: Record<string, string> = {
  uk: "GB", britain: "GB", "great britain": "GB", england: "GB", scotland: "GB", wales: "GB",
  usa: "US", america: "US", "u.s.": "US", "u.s.a.": "US",
  uae: "AE", emirates: "AE", holland: "NL",
};

// When several countries share a calling code (+1, +44, +7), list the best-known first.
const MAIN = ["US", "CA", "GB", "RU"];

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Find by country name ("ger"), ISO code ("de"), or calling code ("44" or "+44").
export function searchCountries(list: Country[], query: string): Country[] {
  const raw = query.trim();
  if (!raw) return list;

  if (/^\+?\d+$/.test(raw)) {
    const digits = raw.replace(/\D/g, "");
    return list
      .filter((c) => c.dial.startsWith(digits))
      .sort(
        (a, b) =>
          a.dial.length - b.dial.length ||
          Number(MAIN.includes(b.iso)) - Number(MAIN.includes(a.iso)) ||
          a.name.localeCompare(b.name, "en")
      );
  }

  const q = fold(raw);
  const aliased = ALIASES[q];
  const rank = (c: Country) => {
    const name = fold(c.name);
    if (aliased) return c.iso === aliased ? 0 : -1;
    if (c.iso.toLowerCase() === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.split(/[\s-]+/).some((w) => w.startsWith(q))) return 2;
    if (name.includes(q)) return 3;
    return -1;
  };
  return list
    .map((c) => ({ c, r: rank(c) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.c.name.localeCompare(b.c.name, "en"))
    .map((x) => x.c);
}
