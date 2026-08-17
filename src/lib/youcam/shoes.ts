import "server-only";
import { getServerEnv } from "../env";
import { getYouCamBaseUrl } from "./http";
import { normalizeYouCamTaskResponse } from "./normalize";
import type { CreateVtoResponse, VtoStatusResponse } from "./types";

export async function createShoesTask(input: {
  srcFileId: string;
  refFileId: string;
  gender: "female" | "male";
  style: "random";
}): Promise<CreateVtoResponse> {
  const { youcamApiKey } = getServerEnv();
  const base = getYouCamBaseUrl();

  const res = await fetch(`${base}/s2s/v2.0/task/shoes`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${youcamApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      src_file_id: input.srcFileId,
      ref_file_id: input.refFileId,
      gender: input.gender,
      style: input.style,
    }),
  });

  if (!res.ok) {
    throw new Error(`YouCam shoes task creation failed (${res.status})`);
  }

  const json = (await res.json()) as { data: { task_id: string } };
  return { taskId: json.data.task_id };
}

export async function getShoesTask(taskId: string): Promise<VtoStatusResponse> {
  const { youcamApiKey } = getServerEnv();
  const base = getYouCamBaseUrl();
  const encoded = encodeURIComponent(taskId);

  const res = await fetch(`${base}/s2s/v2.0/task/shoes/${encoded}`, {
    headers: { Authorization: `Bearer ${youcamApiKey}` },
  });

  if (!res.ok) {
    return { status: "error", message: `YouCam shoes status check failed (${res.status})` };
  }

  const json = await res.json();
  return normalizeYouCamTaskResponse(json);
}
