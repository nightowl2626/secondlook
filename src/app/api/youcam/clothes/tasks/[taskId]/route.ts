import { NextResponse } from "next/server";
import { getClothesTask } from "@/lib/youcam/clothes";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
): Promise<NextResponse> {
  const { taskId } = await params;

  try {
    const status = await getClothesTask(taskId);
    return NextResponse.json(status);
  } catch {
    return NextResponse.json(
      { status: "error", message: "Failed to retrieve task status" },
      { status: 500 }
    );
  }
}
