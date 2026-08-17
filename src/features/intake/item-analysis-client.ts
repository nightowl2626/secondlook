import type { ItemAnalysis } from "@/lib/openrouter/item-analysis";

export type { ItemAnalysis };

export async function analyzeItemPhoto(
  file: File,
  signal?: AbortSignal
): Promise<ItemAnalysis> {
  const form = new FormData();
  form.append("image", file, file.name || "garment.jpg");

  const response = await fetch("/api/openrouter/item-analysis", {
    method: "POST",
    body: form,
    signal,
  });

  const json = await response.json() as { analysis?: ItemAnalysis; error?: string };
  if (!response.ok) {
    throw new Error(json?.error || "Could not detect item details from this photo.");
  }
  return json.analysis as ItemAnalysis;
}
