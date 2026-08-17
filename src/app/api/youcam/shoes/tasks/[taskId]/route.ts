import { NextResponse } from "next/server";
import { getShoesTask } from "@/lib/youcam/shoes";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
): Promise<NextResponse> {
  const { taskId } = await params;

  try {
    const status = await getShoesTask(taskId);
    return NextResponse.json(status);
  } catch {
    return NextResponse.json(
      { status: "error", message: "Failed to retrieve shoes task status" },
      { status: 500 }
    );
  }
}
