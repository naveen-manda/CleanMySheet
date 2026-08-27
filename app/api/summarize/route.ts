import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "Anthropic is not configured" }, { status: 501 });
  }
  const stats = await req.json();
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 200,
    system:
      "Write a short, factual paragraph summarizing spreadsheet cleaning results. No bullet list. No hype.",
    messages: [{ role: "user", content: JSON.stringify(stats) }],
  });
  const summary =
    message.content[0]?.type === "text" ? message.content[0].text.trim() : "";
  return NextResponse.json({ summary });
}
