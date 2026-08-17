import { NextResponse } from "next/server";
import { uploadClothesImage } from "@/lib/youcam/upload";
import { createClothesTask } from "@/lib/youcam/clothes";
import type { ClothesGarmentCategory } from "@/lib/youcam/types";

const VALID_CATEGORIES: ClothesGarmentCategory[] = [
  "upper_body",
  "lower_body",
  "full_body",
];

function isValidCategory(value: string): value is ClothesGarmentCategory {
  return VALID_CATEGORIES.includes(value as ClothesGarmentCategory);
}

async function resolveRefFileId(
  refFile: FormDataEntryValue | null,
  refUrl: FormDataEntryValue | null
): Promise<{ refFileId: string } | { error: string }> {
  if (refFile instanceof File) {
    const bytes = await refFile.arrayBuffer();
    const id = await uploadClothesImage({
      name: refFile.name,
      type: refFile.type || "image/jpeg",
      size: refFile.size,
      bytes,
    });
    return { refFileId: id };
  }

  if (typeof refUrl === "string" && refUrl.trim()) {
    const res = await fetch(refUrl);
    if (!res.ok) {
      throw new Error(`Could not fetch enhanced reference image (${res.status})`);
    }
    const bytes = await res.arrayBuffer();
    const filename = refUrl.split("/").pop() ?? "enhanced-ref.jpg";
    const id = await uploadClothesImage({
      name: filename,
      type: "image/jpeg",
      size: bytes.byteLength,
      bytes,
    });
    return { refFileId: id };
  }

  return { error: "refFile or refUrl is required" };
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const srcFile = formData.get("srcFile");
    const refFile = formData.get("refFile");
    const refUrl = formData.get("refUrl");
    const garmentCategory = formData.get("garmentCategory");

    if (!(srcFile instanceof File)) {
      return NextResponse.json({ error: "srcFile is required" }, { status: 400 });
    }
    if (typeof garmentCategory !== "string" || !isValidCategory(garmentCategory)) {
      return NextResponse.json(
        { error: "garmentCategory must be upper_body, lower_body, or full_body" },
        { status: 400 }
      );
    }

    const refResult = await resolveRefFileId(refFile, refUrl);
    if ("error" in refResult) {
      return NextResponse.json({ error: refResult.error }, { status: 400 });
    }

    const srcBytes = await srcFile.arrayBuffer();
    const srcFileId = await uploadClothesImage({
      name: srcFile.name,
      type: srcFile.type || "image/jpeg",
      size: srcFile.size,
      bytes: srcBytes,
    });

    const { taskId } = await createClothesTask({
      srcFileId,
      refFileId: refResult.refFileId,
      garmentCategory,
    });

    return NextResponse.json({ taskId });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Virtual try-on request failed";
    const apiKey = process.env.YOUCAM_API_KEY ?? "";
    const message = apiKey ? raw.replaceAll(apiKey, "[REDACTED]") : raw;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
