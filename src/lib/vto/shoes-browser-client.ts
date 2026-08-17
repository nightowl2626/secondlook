import type { VtoStatusResponse } from "@/lib/youcam/types";

export type { VtoStatusResponse };

export async function createShoesVto(input: {
  shopperFile: File;
  referenceImagePath: string;
  gender: "female" | "male";
  style: "random";
}): Promise<{ taskId: string }> {
  const refRes = await fetch(input.referenceImagePath);
  if (!refRes.ok) {
    throw new Error("Could not load the reference image for this shoe.");
  }
  const refBlob = await refRes.blob();

  const form = new FormData();
  form.append("srcFile", input.shopperFile);
  form.append("refFile", refBlob);
  form.append("gender", input.gender);
  form.append("style", input.style);

  const taskRes = await fetch("/api/youcam/shoes/tasks", {
    method: "POST",
    body: form,
  });
  if (!taskRes.ok) {
    throw new Error("The shoes VTO request failed. Please try again.");
  }
  const { taskId } = await taskRes.json();
  return { taskId };
}

export async function getShoesVtoStatus(taskId: string): Promise<VtoStatusResponse> {
  const res = await fetch(`/api/youcam/shoes/tasks/${encodeURIComponent(taskId)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch shoes task status for task ${taskId}`);
  }
  return res.json() as Promise<VtoStatusResponse>;
}
