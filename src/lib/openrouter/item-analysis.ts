import "server-only";
import { getOpenRouterVisionEnv } from "@/lib/env";

export type ItemAnalysisField =
  | "name"
  | "category"
  | "color"
  | "material"
  | "brand"
  | "labelSize";

export type ItemSuggestionSource = "visual" | "visible_text";

export type ItemSuggestion = {
  value: string;
  confidence: number;
  source: ItemSuggestionSource;
};

export type ItemAnalysis = Partial<Record<ItemAnalysisField, ItemSuggestion>>;

const ITEM_ANALYSIS_PROMPT = [
  "You are extracting obvious catalog metadata from ONE original second-hand garment or shoe photo.",
  "Return JSON only. Do not use markdown.",
  "Only report information visible in the image.",
  "Do not invent a brand or size from appearance. Brand and labelSize must be null unless readable text in the image supports them.",
  "Material may be a conservative visual guess; lower confidence when uncertain.",
  "Do not assess authenticity, price, condition, fit, measurements, value, era, consignor information, or gender.",
  "",
  'Return exactly this shape:',
  '{',
  '  "name": {"value": string, "confidence": number, "source": "visual"|"visible_text"} | null,',
  '  "category": {"value": string, "confidence": number, "source": "visual"|"visible_text"} | null,',
  '  "color": {"value": string, "confidence": number, "source": "visual"|"visible_text"} | null,',
  '  "material": {"value": string, "confidence": number, "source": "visual"|"visible_text"} | null,',
  '  "brand": {"value": string, "confidence": number, "source": "visible_text"} | null,',
  '  "labelSize": {"value": string, "confidence": number, "source": "visible_text"} | null',
  '}',
  "Confidence must be between 0 and 1.",
  "Prefer null over guessing.",
  "Use a concise resale-friendly item name.",
  "Use a short lowercase category such as coat, dress, knitwear, shirt, trousers, skirt, shoes, or bag.",
].join("\n");

type RawSuggestion = {
  value?: unknown;
  confidence?: unknown;
  source?: unknown;
};

function normalizeSuggestion(raw: unknown): ItemSuggestion | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as RawSuggestion;
  if (typeof r.value !== "string" || !r.value.trim()) return undefined;
  if (typeof r.confidence !== "number" || r.confidence < 0 || r.confidence > 1) return undefined;
  if (r.source !== "visual" && r.source !== "visible_text") return undefined;
  return {
    value: r.value.trim().slice(0, 120),
    confidence: r.confidence,
    source: r.source,
  };
}

const FIELDS: ItemAnalysisField[] = ["name", "category", "color", "material", "brand", "labelSize"];

export async function analyzeGarmentImage(input: {
  imageFile: {
    name: string;
    type: string;
    size: number;
    bytes: ArrayBuffer;
  };
}): Promise<ItemAnalysis> {
  const { apiKey, baseUrl, model } = getOpenRouterVisionEnv();
  const { imageFile } = input;

  // Convert ArrayBuffer → base64 data URL
  const bytes = new Uint8Array(imageFile.bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const b64 = btoa(binary);
  const imageDataUrl = `data:${imageFile.type};base64,${b64}`;

  const body = {
    model,
    temperature: 0,
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: imageDataUrl } },
          { type: "text", text: ITEM_ANALYSIS_PROMPT },
        ],
      },
    ],
  };

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://secondlook.app",
      "X-Title": "SecondLook item analysis",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const safe = detail.replaceAll(apiKey, "[REDACTED]");
    throw new Error(
      `Item analysis request failed (${res.status})${safe ? `: ${safe}` : ""}`
    );
  }

  const json = await res.json() as { choices?: Array<{ message?: { content?: string | null } }> };
  const rawContent = json.choices?.[0]?.message?.content;

  if (typeof rawContent !== "string") {
    throw new Error("Item analysis response was not valid JSON");
  }

  // Strip optional markdown fence
  const stripped = rawContent
    .trim()
    .replace(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/, "$1")
    .trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(stripped) as Record<string, unknown>;
  } catch {
    throw new Error("Item analysis response was not valid JSON");
  }

  const analysis: ItemAnalysis = {};
  for (const field of FIELDS) {
    const suggestion = normalizeSuggestion(parsed[field]);
    if (suggestion) {
      analysis[field] = suggestion;
    }
  }

  return analysis;
}
