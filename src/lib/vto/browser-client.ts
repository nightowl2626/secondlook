import type { VtoStatusResponse } from "@/lib/youcam/types";

export type { VtoStatusResponse };

export async function createClothesVtoFromFiles(input: {
  sourceFile: File;
  referenceFile: File | Blob;
  garmentCategory: "upper_body" | "lower_body" | "full_body";
}): Promise<{ taskId: string }> {
  const form = new FormData();
  form.append("srcFile", input.sourceFile);
  form.append("garmentCategory", input.garmentCategory);
  form.append("refFile", input.referenceFile);

  const taskRes = await fetch("/api/youcam/clothes/tasks", {
    method: "POST",
    body: form,
  });
  if (!taskRes.ok) {
    throw new Error("The virtual try-on request failed. Please try again.");
  }
  const { taskId } = await taskRes.json();
  return { taskId };
}

export async function createClothesVto(input: {
  shopperFile: File;
  referenceImagePath: string;
  garmentCategory: "upper_body" | "lower_body" | "full_body";
}): Promise<{ taskId: string }> {
  const refRes = await fetch(input.referenceImagePath);
  if (!refRes.ok) {
    throw new Error("Could not load the reference image for this garment.");
  }
  const refBlob = await refRes.blob();
  return createClothesVtoFromFiles({
    sourceFile: input.shopperFile,
    referenceFile: refBlob,
    garmentCategory: input.garmentCategory,
  });
}

export async function getVtoStatus(taskId: string): Promise<VtoStatusResponse> {
  const res = await fetch(`/api/youcam/clothes/tasks/${encodeURIComponent(taskId)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch task status for task ${taskId}`);
  }
  return res.json() as Promise<VtoStatusResponse>;
}
