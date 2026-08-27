import { parse, isValid, format } from "date-fns";
import { EMPTY_UNIFIERS } from "@/lib/constants";
import { cellToString, isBlank } from "@/lib/grid";
import type { CellValue } from "@/lib/types";

const DATE_FORMATS = [
  "yyyy-MM-dd",
  "yyyy/MM/dd",
  "MM/dd/yyyy",
  "M/d/yyyy",
  "MM/dd/yy",
  "M/d/yy",
  "dd/MM/yyyy",
  "d/M/yyyy",
  "dd-MM-yyyy",
  "dd.MM.yyyy",
  "MMMM d yyyy",
  "MMMM d, yyyy",
  "MMM d yyyy",
  "MMM d, yyyy",
  "MMM dd yyyy",
  "d MMMM yyyy",
  "d MMM yyyy",
];

export function excelSerialToDate(serial: number): Date | null {
  if (!Number.isFinite(serial) || serial < 20000 || serial > 80000) return null;
  const utc = Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000;
  const d = new Date(utc);
  return isValid(d) ? d : null;
}

export function parseDate(value: CellValue | Date): Date | null {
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

  const slash = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (slash) {
    const a = Number(slash[1]);
    const b = Number(slash[2]);
    if (a > 12 && b <= 12) {
      const parsed = parse(s, slash[3].length === 2 ? "dd/MM/yy" : "dd/MM/yyyy", new Date());
      if (isValid(parsed)) return parsed;
    } else {
      const parsed = parse(
        s,
        slash[3].length === 2 ? "MM/dd/yy" : "MM/dd/yyyy",
        new Date()
      );
      if (isValid(parsed)) return parsed;
    }
  }

  for (const fmt of DATE_FORMATS) {
    const parsed = parse(s, fmt, new Date());
    if (isValid(parsed)) return parsed;
  }

  const native = new Date(s);
  if (!Number.isNaN(native.getTime()) && /[a-z]/i.test(s)) return native;
  return null;
}

export function looksLikeDate(value: CellValue): boolean {
  return parseDate(value) !== null;
}

export function formatDate(value: CellValue | Date, outputFormat: string): string | null {
  const d = parseDate(value);
  if (!d) return null;
  return format(d, outputFormat);
}

export function looksLikeCurrency(value: CellValue): boolean {
  const s = cellToString(value);
  return /[$€£¥]/.test(s) || /^\(.*\)$/.test(s.trim());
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

export function parseNumber(value: CellValue, locale: "us" | "eu" = "us"): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "boolean" || value === null) return null;
  let s = cellToString(value).trim();
  if (!s) return null;

  const pct = s.endsWith("%");
  if (pct) s = s.slice(0, -1).trim();

  const parenNeg = /^\(.*\)$/.test(s);
  if (parenNeg) s = s.slice(1, -1);

  if (locale === "eu") {
    s = s.replace(/[$€£¥\s]/g, "");
    if (s.includes(",") && s.includes(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if (s.includes(",")) {
      s = s.replace(",", ".");
    }
  } else {
    s = s.replace(/[$€£¥,\s]/g, "");
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  let n = Number(s);
  if (!Number.isFinite(n)) return null;
  if (parenNeg) n = -n;
  if (pct) n = n / 100;
  return n;
}

export function formatPhone(value: CellValue, style: "digits" | "dashed" | "parens" = "digits"): string | null {
  const raw = cellToString(value).trim();
  if (!raw) return null;
  const plus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  if (plus) return `+${digits}`;
  const last10 = digits.length >= 10 ? digits.slice(-10) : digits;
  if (style === "parens" && last10.length === 10) {
    return `(${last10.slice(0, 3)}) ${last10.slice(3, 6)}-${last10.slice(6)}`;
  }
  if (style === "dashed" && last10.length === 10) {
    return `${last10.slice(0, 3)}-${last10.slice(3, 6)}-${last10.slice(6)}`;
  }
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

export function isSsnHeader(name: string): boolean {
  return /ssn|sin|national[_\s-]?id|tax[_\s-]?id/i.test(name);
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
  if (!s) return false;
  const digits = s.replace(/\D/g, "");
  const ratio = digits.length / s.length;
  return digits.length >= 7 && digits.length <= 15 && ratio >= 0.5 && !s.includes("@");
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
  return splitName(value) !== null;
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
  return /e-?mail/i.test(name);
}

export function isPhoneHeader(name: string): boolean {
  return /phone|mobile|cell/i.test(name);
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
  const digits = cellToString(value).replace(/\D/g, "");
  if (digits.length < 10) return null;
  return digits.slice(-10).slice(0, 3);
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
