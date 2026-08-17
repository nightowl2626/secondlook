import { NextResponse } from "next/server";
import { cleanupGarmentImage } from "@/lib/openrouter/garment-cleanup";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const imageField = formData.get("image");

    if (!(imageField instanceof File)) {
      return NextResponse.json({ error: "image field (File) is required" }, { status: 400 });
    }

    const bytes = await imageField.arrayBuffer();
    const { dataUrl } = await cleanupGarmentImage({
      imageFile: {
        name: imageField.name,
        type: imageField.type || "image/jpeg",
        size: imageField.size,
        bytes,
      },
    });

    return NextResponse.json({ dataUrl });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Garment cleanup failed";
    const apiKey = process.env.OPENROUTER_API_KEY ?? "";
    const message = apiKey ? raw.replaceAll(apiKey, "[REDACTED]") : raw;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
