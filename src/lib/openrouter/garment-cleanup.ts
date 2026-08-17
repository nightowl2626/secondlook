import "server-only";
import { getOpenRouterEnv } from "@/lib/env";

export type GarmentImageInput = {
  name: string;
  type: string;
  size: number;
  bytes: ArrayBuffer;
};

const CLEANUP_PROMPT = [
  "Clean up this garment photo for resale and catalog preparation.",
  "Preserve the exact garment identity: keep the type, color, print, text, proportions, neckline, sleeves, hemline, and all visible design details faithful to the source.",
  "Do not invent features or alter branding, graphics, or printed text.",
  "Present the garment more clearly as a clean product-style image.",
  "Reduce distracting background clutter and improve framing.",
  "If possible, make the garment appear more neatly arranged and easier to view.",
  "Improve presentation conservatively — do not misrepresent condition or change the item itself.",
  "Preserve the source image orientation. Keep an upright garment upright and use an upright portrait/product framing when the source is upright.",
  "Do not rotate the garment.",
  "Output ONLY the cleaned-up image. No text commentary.",
].join(" ");

type ContentPart =
  | { type: "image_url"; image_url: { url: string } }
  | { type: "text"; text: string }
  | { type: string; [key: string]: unknown };

type ImageUrlPart = { type: "image_url"; image_url: { url: string } };

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | ContentPart[] | null;
      // OpenRouter extension: image-generating models return images here
      images?: ImageUrlPart[];
    };
  }>;
};

function extractDataUrl(
  content: string | ContentPart[] | null | undefined,
  images: ImageUrlPart[] | undefined
): string | null {
  // OpenRouter puts generated images in message.images (not content)
  if (images?.length) {
    const url = images[0].image_url?.url;
    if (url) return url;
  }

  if (!content) return null;

  if (typeof content === "string") {
    const match = content.match(/data:image\/[^;]+;base64,[A-Za-z0-9+/]+=*/);
    return match ? match[0] : null;
  }

  for (const part of content) {
    if (part.type === "image_url") {
      const url = (part as ImageUrlPart).image_url?.url;
      if (url) return url;
    }
  }
  return null;
}

export async function cleanupGarmentImage(input: {
  imageFile: GarmentImageInput;
}): Promise<{ dataUrl: string }> {
  const { apiKey, baseUrl, model } = getOpenRouterEnv();
  const { imageFile } = input;

  // Convert ArrayBuffer → base64
  const bytes = new Uint8Array(imageFile.bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const b64 = btoa(binary);
  const imageDataUrl = `data:${imageFile.type};base64,${b64}`;

  const body = {
    model,
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: imageDataUrl } },
          { type: "text", text: CLEANUP_PROMPT },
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
      "X-Title": "SecondLook garment cleanup",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const safe = detail.replaceAll(apiKey, "[REDACTED]");
    throw new Error(
      `Garment cleanup request failed (${res.status})${safe ? `: ${safe}` : ""}`
    );
  }

  const json = (await res.json()) as ChatCompletionResponse;

  const msg = json.choices?.[0]?.message;
  const content = msg?.content;
  const images = msg?.images;
  const dataUrl = extractDataUrl(content, images);

  if (!dataUrl) {
    throw new Error("Garment cleanup response contained no image data");
  }

  return { dataUrl };
}
