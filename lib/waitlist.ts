export const WAITLIST_SOURCES = ["signin", "upgrade"] as const;
export type WaitlistSource = (typeof WAITLIST_SOURCES)[number];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: string) {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string) {
  const email = normalizeEmail(raw);
  return email.length > 3 && email.length <= 254 && EMAIL_RE.test(email);
}

export function isWaitlistSource(value: unknown): value is WaitlistSource {
  return typeof value === "string" && (WAITLIST_SOURCES as readonly string[]).includes(value);
}
