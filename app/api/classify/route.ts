import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const SYSTEM = `You classify spreadsheet column data. Respond ONLY with JSON array:
[{"id":"string","type":"date"|"name"|"number"|"currency"|"text"|"email"|"phone","confidence":0-1}]
No markdown.`;

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "Anthropic is not configured" }, { status: 501 });
  }

  const body = (await req.json()) as {
    columns?: { id: string; samples: string[] }[];
  };
  const columns = (body.columns ?? []).slice(0, 12).map((c) => ({
    id: String(c.id),
    samples: (c.samples ?? []).slice(0, 15).map(String),
  }));
  if (!columns.length) return NextResponse.json({ results: [] });

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const message = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 400,
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Classify these columns: ${JSON.stringify(columns)}`,
      },
    ],
  });

  const text = message.content[0]?.type === "text" ? message.content[0].text : "[]";
  const json = text.replace(/```json|```/g, "").trim();
  try {
    const results = JSON.parse(json);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
