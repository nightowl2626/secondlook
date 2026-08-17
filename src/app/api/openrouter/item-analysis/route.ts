import { NextResponse } from "next/server";
import { analyzeGarmentImage } from "@/lib/openrouter/item-analysis";

const ACCEPTED = new Set(["image/jpeg", "image/png", "image/heic", "image/heif"]);
const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const imageField = formData.get("image");

    if (!(imageField instanceof File)) {
      return NextResponse.json({ error: "image field (File) is required" }, { status: 400 });
    }

    if (imageField.size > MAX_BYTES) {
      return NextResponse.json({ error: "Image exceeds 10 MB limit" }, { status: 400 });
    }

    const mime = imageField.type || "image/jpeg";
    if (!ACCEPTED.has(mime)) {
      return NextResponse.json(
        { error: `Unsupported MIME type: ${mime}. Accepted: jpeg, png, heic, heif.` },
        { status: 400 }
      );
    }

    const bytes = await imageField.arrayBuffer();
    const analysis = await analyzeGarmentImage({
      imageFile: {
        name: imageField.name,
        type: mime,
        size: imageField.size,
        bytes,
      },
    });

    return NextResponse.json({ analysis });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Item analysis failed";
    const apiKey = process.env.OPENROUTER_API_KEY ?? "";
    const safe = apiKey ? raw.replaceAll(apiKey, "[REDACTED]") : raw;
    console.error("[item-analysis]", safe);
    return NextResponse.json(
      { error: "Could not detect item details from this photo." },
      { status: 500 }
    );
  }
}
