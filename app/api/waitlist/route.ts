import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";
import {
  isValidEmail,
  isWaitlistSource,
  normalizeEmail,
  type WaitlistSource,
} from "@/lib/waitlist";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 8;
const RELAY_MS = 6000;
const hits = new Map<string, number[]>();

type Signup = {
  email: string;
  source: WaitlistSource;
  createdAt: string;
};

function clientKey(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

function allow(key: string) {
  const now = Date.now();
  const next = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (next.length >= MAX_PER_WINDOW) {
    hits.set(key, next);
    return false;
  }
  next.push(now);
  hits.set(key, next);
  return true;
}

async function saveSupabase(signup: Signup) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !service) throw new Error("no supabase");
  const admin = createClient(url, service);
  const { error } = await admin.from("waitlist").upsert(
    { email: signup.email, source: signup.source, created_at: signup.createdAt },
    { onConflict: "email", ignoreDuplicates: true }
  );
  if (error) throw new Error(`supabase ${error.message}`);
}

function ntfyTopic(raw: string) {
  return /^[A-Za-z0-9_-]{8,64}$/.test(raw) ? raw : null;
}

async function pingPhone(topic: string, signup: Signup) {
  const res = await fetch(`https://ntfy.sh/${topic}`, {
    method: "POST",
    headers: {
      Title: `${SITE_NAME} waitlist`,
      Priority: "high",
      Tags: "email,bell",
      Click: SITE_URL,
    },
    signal: AbortSignal.timeout(RELAY_MS),
    body: `${signup.email} (${signup.source})`,
  });
  if (!res.ok) throw new Error(`ntfy ${res.status}`);
}

async function postWebhook(url: string, signup: Signup) {
  const discord = url.includes("discord.com/api/webhooks");
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(RELAY_MS),
    body: JSON.stringify(
      discord
        ? { content: `**${SITE_NAME} waitlist** \`${signup.email}\` (${signup.source})` }
        : signup
    ),
  });
  if (!res.ok) throw new Error(`Webhook ${res.status}`);
}

async function emailOperator(to: string, signup: Signup) {
  const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Origin: SITE_URL,
      Referer: SITE_URL,
    },
    signal: AbortSignal.timeout(RELAY_MS),
    body: JSON.stringify({
      _subject: `${SITE_NAME} waitlist: ${signup.email}`,
      _template: "table",
      _captcha: "false",
      email: signup.email,
      source: signup.source,
      when: signup.createdAt,
      message: `${signup.email} asked to be notified (${signup.source}).`,
    }),
  });
  const raw = await res.text();
  let payload: { success?: string | boolean; message?: string } = {};
  try {
    payload = JSON.parse(raw) as typeof payload;
  } catch {
    throw new Error(`Inbox relay ${res.status}`);
  }
  const ok = payload.success === true || payload.success === "true";
  const activating =
    typeof payload.message === "string" && /activat/i.test(payload.message);
  if (!res.ok || (!ok && !activating)) {
    throw new Error(`Inbox relay ${res.status}: ${payload.message ?? raw.slice(0, 120)}`);
  }
}

async function appendLocalFile(signup: Signup) {
  if (process.env.VERCEL) throw new Error("no local file on Vercel");
  const dir = path.join(process.cwd(), "data");
  const file = path.join(dir, "waitlist.json");
  await mkdir(dir, { recursive: true });
  let rows: Signup[] = [];
  try {
    rows = JSON.parse(await readFile(file, "utf8")) as Signup[];
    if (!Array.isArray(rows)) rows = [];
  } catch {
    rows = [];
  }
  if (rows.some((r) => r.email === signup.email)) return;
  rows.push(signup);
  await writeFile(file, `${JSON.stringify(rows, null, 2)}\n`, "utf8");
}

export async function POST(req: Request) {
  if (!allow(clientKey(req))) {
    return NextResponse.json({ error: "Too many tries. Wait an hour." }, { status: 429 });
  }

  let body: { email?: string; source?: string; website?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (body.website) {
    return NextResponse.json({ ok: true });
  }

  if (!isValidEmail(body.email ?? "") || !isWaitlistSource(body.source)) {
    return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  }

  const signup: Signup = {
    email: normalizeEmail(body.email!),
    source: body.source,
    createdAt: new Date().toISOString(),
  };

  const notify = process.env.WAITLIST_NOTIFY_EMAIL?.trim();
  const webhook = process.env.WAITLIST_WEBHOOK_URL?.trim();
  const ntfy = ntfyTopic(process.env.WAITLIST_NTFY_TOPIC?.trim() ?? "");
  const supabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const tasks: Promise<void>[] = [];
  if (supabase) tasks.push(saveSupabase(signup));
  if (ntfy) tasks.push(pingPhone(ntfy, signup));
  if (webhook) tasks.push(postWebhook(webhook, signup));
  if (notify) tasks.push(emailOperator(notify, signup));
  if (!process.env.VERCEL) tasks.push(appendLocalFile(signup));

  if (!tasks.length) {
    return NextResponse.json(
      { error: "Waitlist is not configured yet. Add WAITLIST_NTFY_TOPIC or a Discord webhook." },
      { status: 503 }
    );
  }

  const results = await Promise.allSettled(tasks);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("[waitlist]", result.reason);
    }
  }
  if (!results.some((r) => r.status === "fulfilled")) {
    return NextResponse.json({ error: "Could not save your email. Try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
