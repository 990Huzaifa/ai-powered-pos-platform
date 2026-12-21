import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export type CallingCodeOption = {
  country: CountryCode;
  name: string;
  callingCode: string;
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

export const callingCodeOptions: CallingCodeOption[] = getCountries()
  .map((country) => ({
    country,
    name: regionNames.of(country) || country,
    callingCode: `+${getCountryCallingCode(country)}`,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export function splitDisplayPhone(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return { country: "" as CountryCode | "", phoneCountryCode: "", phoneNationalNumber: "" };
  }

  const candidate = trimmed.startsWith("+") ? trimmed : `+${trimmed.replace(/\D/g, "")}`;
  const parsed = parsePhoneNumberFromString(candidate);
  if (!parsed?.countryCallingCode) {
    return {
      country: "" as CountryCode | "",
      phoneCountryCode: "",
      phoneNationalNumber: trimmed.replace(/\D/g, ""),
    };
  }

  return {
    country: (parsed.country || "") as CountryCode | "",
    phoneCountryCode: `+${parsed.countryCallingCode}`,
    phoneNationalNumber: parsed.nationalNumber,
  };
}

export function callingCodeForCountry(country: string) {
  return callingCodeOptions.find((option) => option.country === country)?.callingCode ?? "";
}
