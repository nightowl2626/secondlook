import { getServerEnv } from "../env";
import { getYouCamBaseUrl } from "./http";
import { normalizeYouCamTaskResponse } from "./normalize";
import type { ClothesGarmentCategory, CreateVtoResponse, VtoStatusResponse } from "./types";

export async function createClothesTask(input: {
  srcFileId: string;
  refFileId: string;
  garmentCategory: ClothesGarmentCategory;
}): Promise<CreateVtoResponse> {
  const { youcamApiKey } = getServerEnv();
  const base = getYouCamBaseUrl();

  const res = await fetch(`${base}/s2s/v2.0/task/cloth-v3`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${youcamApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      src_file_id: input.srcFileId,
      ref_file_id: input.refFileId,
      garment_category: input.garmentCategory,
    }),
  });

  if (!res.ok) {
    throw new Error(`YouCam task creation failed (${res.status})`);
  }

  const json = (await res.json()) as { data: { task_id: string } };
  return { taskId: json.data.task_id };
}

export async function getClothesTask(taskId: string): Promise<VtoStatusResponse> {
  const { youcamApiKey } = getServerEnv();
  const base = getYouCamBaseUrl();
  const encoded = encodeURIComponent(taskId);

  const res = await fetch(`${base}/s2s/v2.0/task/cloth-v3/${encoded}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${youcamApiKey}`,
    },
  });

  if (!res.ok) {
    return { status: "error", message: `YouCam status check failed (${res.status})` };
  }

  const json = await res.json();
  return normalizeYouCamTaskResponse(json);
}
