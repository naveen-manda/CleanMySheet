import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";

async function authed(): Promise<
  | { supabase: SupabaseClient; user: User; error?: undefined }
  | { error: NextResponse; supabase?: undefined; user?: undefined }
> {
  const supabase = await createSupabaseServer();
  if (!supabase) {
    return { error: NextResponse.json({ error: "Auth not configured" }, { status: 501 }) };
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { supabase, user };
}

export async function GET() {
  const ctx = await authed();
  if (ctx.error) return ctx.error;
  const { data, error } = await ctx.supabase
    .from("saved_recipes")
    .select("*")
    .eq("user_id", ctx.user.id)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ recipes: data });
}

export async function POST(req: Request) {
  const ctx = await authed();
  if (ctx.error) return ctx.error;

  const { data: profile } = await ctx.supabase
    .from("users")
    .select("plan")
    .eq("id", ctx.user.id)
    .maybeSingle();
  if (profile?.plan !== "pro") {
    return NextResponse.json({ error: "Saved recipes are a Pro feature" }, { status: 402 });
  }

  const body = await req.json();
  const { data, error } = await ctx.supabase
    .from("saved_recipes")
    .insert({
      user_id: ctx.user.id,
      name: String(body.name ?? "Untitled recipe"),
      rules: body.rules ?? {},
      header_fingerprint: body.headerFingerprint ?? null,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ recipe: data });
}
