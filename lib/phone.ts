import { getCountries, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js/min";

const SUPPORTED = new Set<string>(getCountries());

export function isSupportedCountry(code: string): code is CountryCode {
  return SUPPORTED.has(code);
}

// Turns what someone typed ("07400 123456" + country GB) into international format ("+447400123456").
// Checks the number's length and shape only; we don't verify numbers by SMS, so a brand-new real
// number range is never rejected just because the library's data is a few months old.
export function toE164(country: string, national: string): string | null {
  if (!isSupportedCountry(country)) return null;
  const parsed = parsePhoneNumberFromString(national, country);
  return parsed?.isPossible() ? parsed.number : null;
}
