import { NextResponse } from "next/server";
import { uploadYouCamFile } from "@/lib/youcam/upload";
import { createShoesTask } from "@/lib/youcam/shoes";

const VALID_GENDERS = ["female", "male"] as const;
const VALID_STYLES = ["random"] as const;

type Gender = (typeof VALID_GENDERS)[number];
type Style = (typeof VALID_STYLES)[number];

function isValidGender(v: string): v is Gender {
  return VALID_GENDERS.includes(v as Gender);
}
function isValidStyle(v: string): v is Style {
  return VALID_STYLES.includes(v as Style);
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const srcFile = formData.get("srcFile");
    const refFile = formData.get("refFile");
    const gender = formData.get("gender");
    const style = formData.get("style");

    if (!(srcFile instanceof File)) {
      return NextResponse.json({ error: "srcFile is required" }, { status: 400 });
    }
    if (!(refFile instanceof File)) {
      return NextResponse.json({ error: "refFile is required" }, { status: 400 });
    }
    if (typeof gender !== "string" || !isValidGender(gender)) {
      return NextResponse.json({ error: "gender must be female or male" }, { status: 400 });
    }
    if (typeof style !== "string" || !isValidStyle(style)) {
      return NextResponse.json({ error: "style must be random" }, { status: 400 });
    }

    const [srcBytes, refBytes] = await Promise.all([
      srcFile.arrayBuffer(),
      refFile.arrayBuffer(),
    ]);

    const [srcFileId, refFileId] = await Promise.all([
      uploadYouCamFile({
        endpoint: "/s2s/v2.0/file/shoes",
        image: { name: srcFile.name, type: srcFile.type || "image/jpeg", size: srcFile.size, bytes: srcBytes },
      }),
      uploadYouCamFile({
        endpoint: "/s2s/v2.0/file/shoes",
        image: { name: refFile.name, type: refFile.type || "image/jpeg", size: refFile.size, bytes: refBytes },
      }),
    ]);

    const { taskId } = await createShoesTask({ srcFileId, refFileId, gender, style });
    return NextResponse.json({ taskId });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Shoes VTO request failed";
    const apiKey = process.env.YOUCAM_API_KEY ?? "";
    const message = apiKey ? raw.replaceAll(apiKey, "[REDACTED]") : raw;
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
