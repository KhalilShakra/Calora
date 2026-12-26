import {
  FOOD_VISION_JSON_SCHEMA,
  FOOD_VISION_SYSTEM_PROMPT,
  demoVisionResult,
  emptyVisionResult,
  parseVisionJson,
} from "@/lib/ai/vision";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_IMAGE_CHARS = 8_000_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 30;
const hits = new Map<string, number[]>();

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!allow(ip)) {
    return NextResponse.json({ error: "Too many photo scans. Try again in a few minutes." }, { status: 429 });
  }

  let body: { imageBase64?: unknown; lang?: unknown };
  try {
    body = (await request.json()) as { imageBase64?: unknown; lang?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const lang = body.lang === "en" ? "en" : "sv";

  const image = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
  if (!image) {
    return NextResponse.json({ error: "imageBase64 is required" }, { status: 400 });
  }
  if (image.length > MAX_IMAGE_CHARS) {
    return NextResponse.json({ error: "Image is too large" }, { status: 413 });
  }
  if (!isImagePayload(image)) {
    return NextResponse.json({ error: "imageBase64 must be a JPEG, PNG, WebP, or GIF image" }, { status: 400 });
  }

  const provider = (process.env.AI_PROVIDER ?? "openai").toLowerCase();
  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!openaiKey && !geminiKey) {
    return NextResponse.json({ result: demoVisionResult(lang), demo: true });
  }

  try {
    const raw =
      provider === "gemini" && geminiKey
        ? await callGemini(image, geminiKey, lang)
        : await callOpenAI(image, openaiKey ?? "", lang);
    return NextResponse.json({ result: parseVisionJson(raw), demo: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Vision failed";
    return NextResponse.json(
      { error: message, result: emptyVisionResult(message) },
      { status: 502 },
    );
  }
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function allow(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

function isImagePayload(value: string): boolean {
  const dataUrl = value.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([a-z0-9+/=\s]+)$/i);
  if (dataUrl) return dataUrl[2].replace(/\s/g, "").length >= 32;
  return /^[a-z0-9+/=\s]+$/i.test(value) && value.replace(/\s/g, "").length >= 32;
}

function visionPrompt(lang: "en" | "sv"): string {
  if (lang !== "sv") return FOOD_VISION_SYSTEM_PROMPT;
  return `${FOOD_VISION_SYSTEM_PROMPT}\n- Write meal_summary, item names, and assumptions in simple modern Swedish.`;
}

async function callOpenAI(imageBase64: string, apiKey: string, lang: "en" | "sv"): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL ?? "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: visionPrompt(lang) },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this meal photo. Respond with JSON matching this schema: ${JSON.stringify(FOOD_VISION_JSON_SCHEMA)}`,
            },
            { type: "image_url", image_url: { url: imageBase64 } },
          ],
        },
      ],
    }),
  });
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  if (!res.ok) throw new Error(json.error?.message || "OpenAI vision error");
  return json.choices?.[0]?.message?.content ?? "{}";
}

async function callGemini(imageBase64: string, apiKey: string, lang: "en" | "sv"): Promise<string> {
  const [, meta, data] = imageBase64.match(/^data:(.+);base64,(.+)$/) ?? [];
  const inlineData = data
    ? { mime_type: meta, data }
    : { mime_type: "image/jpeg", data: imageBase64 };
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_VISION_MODEL ?? "gemini-2.0-flash"}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: visionPrompt(lang) }] },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Analyze this meal photo. Respond with JSON matching this schema: ${JSON.stringify(FOOD_VISION_JSON_SCHEMA)}`,
              },
              { inline_data: inlineData },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    },
  );
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };
  if (!res.ok) throw new Error(json.error?.message || "Gemini vision error");
  return json.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
}
