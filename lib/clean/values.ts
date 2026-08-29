import { parse, isValid, format } from "date-fns";
import parsePhoneNumberFromString, { type CountryCode } from "libphonenumber-js/max";
import { EMPTY_UNIFIERS } from "@/lib/constants";
import { cellToString, isBlank } from "@/lib/grid";
import type { CellValue } from "@/lib/types";

export type DateOrder = "dmy" | "mdy" | "ambiguous";
export type NumberLocale = "us" | "eu" | "in" | "auto";
export type PhoneStyle = "international" | "digits" | "dashed" | "parens";
export type PhoneHint = { defaultCountry?: CountryCode; candidates: CountryCode[] };

const DATE_FORMATS = [
  "yyyy-MM-dd",
  "yyyy/MM/dd",
  "MMMM d yyyy",
  "MMMM d, yyyy",
  "MMM d yyyy",
  "MMM d, yyyy",
  "MMM dd yyyy",
  "d MMMM yyyy",
  "d MMM yyyy",
  "dd MMM yyyy",
];

const SLASH_DATE = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/;
const CURRENCY_SYMBOLS = /[$€£¥₹]/g;
const CURRENCY_WORDS = /\bRs\.?\s*|\bINR\b|\bUSD\b|\bEUR\b|\bGBP\b|\bJPY\b/gi;
const INDIAN_GROUPING = /\d{1,2},\d{2},\d{3}/;
const NANP_FORMAT = /^(?:\+?1[\s.-]*)?(?:\(?\d{3}\)?[\s.-]+\d{3}[\s.-]+\d{4})$/;
const AADHAAR_BARE = /^\d{4}[\s-]?\d{4}[\s-]?\d{4}$/;

export function excelSerialToDate(serial: number): Date | null {
  if (!Number.isFinite(serial) || serial < 20000 || serial > 80000) return null;
  const utc = Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000;
  const d = new Date(utc);
  return isValid(d) ? d : null;
}

export function inferDateOrder(values: Iterable<CellValue>): DateOrder {
  let dmy = 0;
  let mdy = 0;
  for (const value of values) {
    const s = cellToString(value).trim();
    const slash = s.match(SLASH_DATE);
    if (!slash) continue;
    const a = Number(slash[1]);
    const b = Number(slash[2]);
    if (a > 12 && b >= 1 && b <= 12) dmy += 1;
    else if (b > 12 && a >= 1 && a <= 12) mdy += 1;
  }
  if (dmy > mdy) return "dmy";
  if (mdy > dmy) return "mdy";
  return "ambiguous";
}

function parseSlashDate(s: string, order: DateOrder): Date | null {
  const slash = s.match(SLASH_DATE);
  if (!slash) return null;
  const a = Number(slash[1]);
  const b = Number(slash[2]);
  const year = slash[3];
  const yfmt = year.length === 2 ? "yy" : "yyyy";
  const normalized = `${slash[1]}/${slash[2]}/${year}`;
  const parseWith = (pattern: "dmy" | "mdy") => {
    const fmt = pattern === "dmy" ? `d/M/${yfmt}` : `M/d/${yfmt}`;
    const parsed = parse(normalized, fmt, new Date());
    return isValid(parsed) ? parsed : null;
  };
  if (a > 12 && b >= 1 && b <= 12) return parseWith("dmy");
  if (b > 12 && a >= 1 && a <= 12) return parseWith("mdy");
  if (a > 12 || b > 12) return null;
  if (order === "dmy") return parseWith("dmy");
  if (order === "mdy") return parseWith("mdy");
  return null;
}

export function isAmbiguousSlashDate(value: CellValue): boolean {
  const s = cellToString(value).trim();
  const slash = s.match(SLASH_DATE);
  if (!slash) return false;
  const a = Number(slash[1]);
  const b = Number(slash[2]);
  return a >= 1 && a <= 12 && b >= 1 && b <= 12;
}

export function parseDate(value: CellValue | Date, order: DateOrder = "ambiguous"): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (value === null || value === "") return null;
  if (typeof value === "number") {
    return excelSerialToDate(value);
  }
  const s = cellToString(value).trim();
  if (!s) return null;

  if (/^\d{5}$/.test(s)) {
    const serial = excelSerialToDate(Number(s));
    if (serial) return serial;
  }

  const iso = parse(s.slice(0, 10), "yyyy-MM-dd", new Date());
  if (/^\d{4}-\d{2}-\d{2}/.test(s) && isValid(iso)) return iso;

  if (SLASH_DATE.test(s)) return parseSlashDate(s, order);

  for (const fmt of DATE_FORMATS) {
    const parsed = parse(s, fmt, new Date());
    if (isValid(parsed)) return parsed;
  }

  const native = new Date(s);
  if (!Number.isNaN(native.getTime()) && /[a-z]/i.test(s)) return native;
  return null;
}

export function looksLikeDate(value: CellValue, order: DateOrder = "ambiguous"): boolean {
  if (parseDate(value, order) !== null) return true;
  return SLASH_DATE.test(cellToString(value).trim());
}

export function formatDate(
  value: CellValue | Date,
  outputFormat: string,
  order: DateOrder = "ambiguous"
): string | null {
  const d = parseDate(value, order);
  if (!d) return null;
  return format(d, outputFormat);
}

export function looksLikeCurrency(value: CellValue): boolean {
  const s = cellToString(value);
  return /[$€£¥₹]/.test(s) || /\bRs\.?|\bINR\b/i.test(s) || /^\(.*\)$/.test(s.trim());
}

export function normalizeEmpty(value: CellValue): CellValue {
  if (value === null) return null;
  if (typeof value === "number" || typeof value === "boolean") return value;
  const s = value.trim();
  if (EMPTY_UNIFIERS.has(s.toLowerCase())) return null;
  return value;
}

export function trimCell(value: CellValue): CellValue {
  if (typeof value !== "string") return value;
  return value.replace(/\s+/g, " ").trim();
}

export function unifyEmptyCell(value: CellValue): CellValue {
  return normalizeEmpty(typeof value === "string" ? value : value);
}

function stripCurrencyNoise(s: string): string {
  return s.replace(CURRENCY_SYMBOLS, "").replace(CURRENCY_WORDS, "").replace(/\s+/g, "");
}

function detectNumberLocaleFromString(s: string): "us" | "eu" | "in" | null {
  const t = stripCurrencyNoise(s);
  if (INDIAN_GROUPING.test(t)) return "in";
  const lastComma = t.lastIndexOf(",");
  const lastDot = t.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) return lastComma > lastDot ? "eu" : "us";
  if (lastComma >= 0) {
    const after = t.length - lastComma - 1;
    if (after === 3) return "us";
    if (after > 0 && after <= 2) return "eu";
  }
  if (lastDot >= 0 && lastComma < 0) {
    const parts = t.split(".");
    if (parts.length > 2) return "eu";
  }
  return null;
}

export function inferNumberLocale(values: Iterable<CellValue>): "us" | "eu" | "in" {
  let inVotes = 0;
  let euVotes = 0;
  let usVotes = 0;
  for (const value of values) {
    if (typeof value === "number" || isBlank(value)) continue;
    const detected = detectNumberLocaleFromString(cellToString(value).trim());
    if (detected === "in") inVotes += 1;
    else if (detected === "eu") euVotes += 1;
    else if (detected === "us") usVotes += 1;
  }
  if (inVotes === 0 && euVotes === 0 && usVotes === 0) return "us";
  if (inVotes >= euVotes && inVotes >= usVotes) return "in";
  if (euVotes > usVotes) return "eu";
  return "us";
}

function parseNumberWithLocale(s: string, locale: "us" | "eu" | "in"): number | null {
  let t = stripCurrencyNoise(s);
  if (locale === "eu") {
    if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, "").replace(",", ".");
    else if (t.includes(",")) t = t.replace(",", ".");
    else if ((t.match(/\./g) ?? []).length > 1) t = t.replace(/\./g, "");
    else if (/^-?\d+\.\d{3}$/.test(t)) t = t.replace(".", "");
  } else {
    t = t.replace(/,/g, "");
  }
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function parseNumber(
  value: CellValue,
  locale: NumberLocale = "auto",
  hint: "us" | "eu" | "in" = "us"
): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean" || value === null) return null;
  let s = cellToString(value).trim();
  if (!s) return null;

  const pct = s.endsWith("%");
  if (pct) s = s.slice(0, -1).trim();

  const parenNeg = /^\(.*\)$/.test(s);
  if (parenNeg) s = s.slice(1, -1);

  const resolved =
    locale === "auto" ? (detectNumberLocaleFromString(s) ?? hint) : locale;
  let n = parseNumberWithLocale(s, resolved);
  if (n === null) return null;
  if (parenNeg) n = -n;
  if (pct) n = n / 100;
  return n;
}

function uniqueCountries(codes: Array<CountryCode | undefined>): CountryCode[] {
  const seen = new Set<CountryCode>();
  const out: CountryCode[] = [];
  for (const code of codes) {
    if (!code || seen.has(code)) continue;
    seen.add(code);
    out.push(code);
  }
  return out;
}

function parseInternationalPhone(raw: string) {
  const intl = raw.trim().replace(/^00[\s-]*/, "+");
  if (!intl.startsWith("+")) return undefined;
  const parsed = parsePhoneNumberFromString(intl);
  return parsed?.isPossible() ? parsed : undefined;
}

function parsePhoneValue(raw: string, hint?: PhoneHint) {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const international = parseInternationalPhone(trimmed);
  if (international) return international;

  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) {
    const parsed = parsePhoneNumberFromString(`+${digits}`);
    if (parsed?.isPossible()) return parsed;
  }

  if (NANP_FORMAT.test(trimmed)) {
    const parsed =
      parsePhoneNumberFromString(trimmed, "US") ?? parsePhoneNumberFromString(trimmed, "CA");
    if (parsed?.isPossible()) return parsed;
  }

  const bareNational = !/^(?:\+|00)/.test(trimmed) && !NANP_FORMAT.test(trimmed);
  const countries = uniqueCountries([hint?.defaultCountry, ...(hint?.candidates ?? [])]).filter(
    (country) => {
      if (!bareNational) return true;
      if (country === "US" || country === "CA") return hint?.defaultCountry === country;
      return true;
    }
  );
  const hits = [];
  for (const country of countries) {
    const parsed = parsePhoneNumberFromString(trimmed, country);
    if (parsed?.isPossible()) hits.push(parsed);
  }
  const valid = hits.filter((p) => p.isValid());
  if (valid.length === 1) return valid[0];
  if (hits.length === 1) return hits[0];
  return undefined;
}

export function inferPhoneHint(values: Iterable<CellValue>): PhoneHint {
  const votes = new Map<CountryCode, number>();
  for (const value of values) {
    const raw = cellToString(value).trim();
    if (!raw) continue;
    const fromPlus = parseInternationalPhone(raw);
    if (fromPlus?.country) votes.set(fromPlus.country, (votes.get(fromPlus.country) ?? 0) + 1);
  }
  const candidates = [...votes.keys()];
  let defaultCountry: CountryCode | undefined;
  let best = 0;
  let second = 0;
  for (const n of votes.values()) {
    if (n > best) {
      second = best;
      best = n;
    } else if (n > second) {
      second = n;
    }
  }
  if (best > second) {
    for (const [country, n] of votes) {
      if (n === best) defaultCountry = country;
    }
  }
  return { defaultCountry, candidates };
}

function formatParsedPhone(
  parsed: NonNullable<ReturnType<typeof parsePhoneNumberFromString>>,
  style: PhoneStyle
): string {
  if (style === "digits") return parsed.number;
  if ((style === "parens" || style === "dashed") && (parsed.country === "US" || parsed.country === "CA")) {
    const n = parsed.nationalNumber;
    if (n.length === 10) {
      return style === "parens"
        ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`
        : `${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}`;
    }
  }
  return parsed.formatInternational();
}

export function formatPhone(
  value: CellValue,
  style: PhoneStyle = "international",
  hint?: PhoneHint
): string | null {
  const raw = cellToString(value).trim();
  if (!raw) return null;
  const parsed = parsePhoneValue(raw, hint);
  if (parsed) return formatParsedPhone(parsed, style);

  const plus = /^(?:\+|00)/.test(raw);
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  if (plus) return `+${digits}`;
  return digits;
}

export function extractEmailDomain(value: CellValue): string | null {
  const email = normalizeEmail(value);
  if (!email) return null;
  return email.split("@")[1] ?? null;
}

export function applyCaseStyle(
  value: CellValue,
  style: "title" | "upper" | "lower" | "sentence"
): CellValue {
  if (typeof value !== "string" || !value.trim()) return value;
  const s = value;
  if (style === "upper") return s.toUpperCase();
  if (style === "lower") return s.toLowerCase();
  if (style === "sentence") {
    const t = s.toLowerCase();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  return s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

export function splitAddress(value: CellValue): {
  street: string;
  city: string;
  state: string;
  zip: string;
} | null {
  if (isBlank(value)) return null;
  const s = cellToString(value).replace(/\s+/g, " ").trim();
  const m = s.match(/^(.*?),\s*([^,]+),\s*([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  if (!m) return null;
  return { street: m[1].trim(), city: m[2].trim(), state: m[3].toUpperCase(), zip: m[4] };
}

export function stripHtml(value: CellValue): CellValue {
  if (typeof value !== "string" || !/[<>]/.test(value)) return value;
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function stripSpecial(value: CellValue, allow = "._-"): CellValue {
  if (typeof value !== "string") return value;
  const extra = allow.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`[^a-zA-Z0-9${extra}]`, "g");
  return value.replace(re, "");
}

export function unicodeFold(value: CellValue): CellValue {
  if (typeof value !== "string") return value;
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const GENDER: Record<string, string> = {
  m: "Male",
  male: "Male",
  man: "Male",
  f: "Female",
  female: "Female",
  woman: "Female",
  nb: "Non-binary",
  "non-binary": "Non-binary",
  nonbinary: "Non-binary",
  other: "Other",
};

export function mapGender(value: CellValue): CellValue {
  if (isBlank(value)) return value;
  const key = cellToString(value).trim().toLowerCase();
  return GENDER[key] ?? value;
}

const YESNO: Record<string, string> = {
  y: "Yes",
  yes: "Yes",
  true: "Yes",
  "1": "Yes",
  n: "No",
  no: "No",
  false: "No",
  "0": "No",
};

export function mapYesNo(value: CellValue): CellValue {
  if (isBlank(value)) return value;
  const key = cellToString(value).trim().toLowerCase();
  return YESNO[key] ?? value;
}

export function isAddressHeader(name: string): boolean {
  return /^(address|street|mailing|full[_\s-]?address)$/i.test(name.trim());
}

export function isSkuHeader(name: string): boolean {
  return /sku|part[_\s-]?no|product[_\s-]?code|item[_\s-]?code/i.test(name);
}

export function isGenderHeader(name: string): boolean {
  return /gender|sex/i.test(name);
}

export function isYesNoHeader(name: string): boolean {
  return /^(yes|y\/n|active|opt[_\s-]?in|consent|boolean)/i.test(name.trim()) || /yes.?no/i.test(name);
}

export function isNationalIdHeader(name: string): boolean {
  return /aadhaar|aadhar|uidai|\buid\b|\bpan\b|ssn|sin|national[_\s-]?id|tax[_\s-]?id|\bnin\b|emirates[_\s-]?id/i.test(
    name
  );
}

export function isSsnHeader(name: string): boolean {
  return isNationalIdHeader(name);
}

export function isFirstNameHeader(name: string): boolean {
  return /^(first[_\s-]?name|firstname|given)$/i.test(name.trim());
}

export function isLastNameHeader(name: string): boolean {
  return /^(last[_\s-]?name|lastname|surname|family[_\s-]?name)$/i.test(name.trim());
}

export function looksLikeHtml(value: CellValue): boolean {
  return typeof value === "string" && /<\/?[a-z][\s\S]*>/i.test(value);
}

export function normalizeEmail(value: CellValue): string | null {
  const s = cellToString(value).trim().toLowerCase();
  if (!s.includes("@")) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return null;
  return s;
}

export function looksLikeEmail(value: CellValue): boolean {
  return normalizeEmail(value) !== null;
}

export function normalizePhone(value: CellValue): string | null {
  return formatPhone(value, "digits");
}

export function looksLikePhone(value: CellValue): boolean {
  const s = cellToString(value).trim();
  if (!s || s.includes("@")) return false;
  if (AADHAAR_BARE.test(s) && !/^[+]/.test(s)) return false;
  const parsed = parsePhoneValue(s);
  if (parsed?.isPossible()) return true;
  return Boolean(parseInternationalPhone(s)?.isPossible());
}

export function splitName(value: CellValue): { first: string; last: string } | null {
  if (isBlank(value)) return null;
  const s = cellToString(value).replace(/\s+/g, " ").trim();
  if (!s) return null;

  if (s.includes(",")) {
    const [last, ...rest] = s.split(",");
    const first = rest.join(",").trim();
    if (!last.trim() || !first) return null;
    return { first, last: last.trim() };
  }

  const parts = s.split(" ");
  if (parts.length < 2) return null;
  const last = parts[parts.length - 1];
  const first = parts.slice(0, -1).join(" ");
  return { first, last };
}

export function looksLikeName(value: CellValue): boolean {
  if (isBlank(value)) return false;
  const s = cellToString(value).replace(/\s+/g, " ").trim();
  if (!s) return false;
  if (s.includes(",")) return splitName(value) !== null;
  return s.split(" ").length >= 3 && splitName(value) !== null;
}

export function isIdHeader(name: string): boolean {
  const n = name.trim();
  return /^(id|uuid|guid|pk|row[_ ]?id)$/i.test(n) || /(_id|Id)$/.test(n);
}

export function isNameHeader(name: string): boolean {
  return /^(full[_\s-]?name|customer[_\s-]?name|client[_\s-]?name|contact[_\s-]?name|person|name)$/i.test(
    name.trim()
  );
}

export function isEmailHeader(name: string): boolean {
  return /e-?mail|mail[_\s-]?id/i.test(name);
}

export function isPhoneHeader(name: string): boolean {
  if (isNationalIdHeader(name) || isNameHeader(name)) return false;
  return /phone|mobile|cell|whatsapp|\bmob\b|\btel\b|^contact$|contact[_\s-]?(?:no|num|number)/i.test(
    name
  );
}

export function isDateHeader(name: string): boolean {
  return /date|dob|birth|created|updated|day/i.test(name);
}

export function isLikertHeader(name: string): boolean {
  return /likert|satisfaction|agree|rating|scale|nps/i.test(name);
}

export function isPadHeader(name: string): boolean {
  return /invoice|order[_\s-]?no|zip|postcode|sku|code|account/i.test(name);
}

export function extractAreaCode(value: CellValue): string | null {
  const parsed = parsePhoneValue(cellToString(value).trim());
  if (parsed && (parsed.country === "US" || parsed.country === "CA") && parsed.nationalNumber.length === 10) {
    return parsed.nationalNumber.slice(0, 3);
  }
  const raw = cellToString(value).trim();
  if (!NANP_FORMAT.test(raw)) return null;
  const digits = raw.replace(/\D/g, "");
  const last10 = digits.length >= 10 ? digits.slice(-10) : digits;
  if (last10.length !== 10) return null;
  return last10.slice(0, 3);
}

export function padZeros(value: CellValue, width: number): CellValue {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
    return String(value).padStart(width, "0");
  }
  const s = cellToString(value).trim();
  if (!/^\d+$/.test(s)) return value;
  return s.padStart(width, "0");
}

export function maskSsn(value: CellValue): CellValue {
  const digits = cellToString(value).replace(/\D/g, "");
  if (digits.length < 4) return value;
  return `***-**-${digits.slice(-4)}`;
}

const LIKERT: Record<string, string> = {
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  sd: "1",
  "strongly disagree": "1",
  disagree: "2",
  "neither agree nor disagree": "3",
  neither: "3",
  neutral: "3",
  agree: "4",
  sa: "5",
  "strongly agree": "5",
  "very dissatisfied": "1",
  dissatisfied: "2",
  satisfied: "4",
  "very satisfied": "5",
};

export function mapLikert(value: CellValue): CellValue {
  if (isBlank(value)) return value;
  const key = cellToString(value).trim().toLowerCase();
  return LIKERT[key] ?? value;
}
