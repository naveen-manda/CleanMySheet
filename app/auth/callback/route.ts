import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createSupabaseServer();
  if (!supabase) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/clean";
  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.email) {
      await supabase.from("users").upsert(
        { id: user.id, email: user.email },
        { onConflict: "id" }
      );
    }
  }
  return NextResponse.redirect(new URL(next, origin));
}
