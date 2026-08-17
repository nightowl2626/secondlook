import { getServerEnv } from "../env";
import { getYouCamBaseUrl } from "./http";

export type UploadableImage = {
  name: string;
  type: string;
  size: number;
  bytes: ArrayBuffer;
};

type SupportedEndpoint =
  | "/s2s/v2.0/file/cloth-v3"
  | "/s2s/v2.0/file/enhance"
  | "/s2s/v2.0/file/shoes";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export async function uploadYouCamFile(input: {
  endpoint: SupportedEndpoint;
  image: UploadableImage;
}): Promise<string> {
  const { endpoint, image } = input;

  if (image.size > MAX_FILE_BYTES) {
    throw new Error(`Image exceeds 10 MB limit (${image.size} bytes)`);
  }

  const { youcamApiKey } = getServerEnv();
  const base = getYouCamBaseUrl();

  const slotRes = await fetch(`${base}${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${youcamApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      files: [{
        content_type: image.type,
        file_name: image.name,
        file_size: image.size,
      }],
    }),
  });

  if (!slotRes.ok) {
    const detail = await slotRes.text().catch(() => "");
    throw new Error(
      `YouCam file slot request failed (${slotRes.status})${detail ? `: ${detail}` : ""}`
    );
  }

  const slotJson = (await slotRes.json()) as {
    data: {
      files: Array<{
        file_id: string;
        requests: Array<{ url: string; headers: Record<string, string> }>;
      }>;
    };
  };

  const fileEntry = slotJson.data.files[0];
  const { file_id: fileId, requests } = fileEntry;
  const { url: signedUrl, headers: signedHeaders } = requests[0];

  const putRes = await fetch(signedUrl, {
    method: "PUT",
    headers: signedHeaders,
    body: image.bytes,
  });

  if (!putRes.ok) {
    throw new Error(`Signed upload PUT failed (${putRes.status})`);
  }

  return fileId;
}

export async function uploadClothesImage(image: UploadableImage): Promise<string> {
  return uploadYouCamFile({ endpoint: "/s2s/v2.0/file/cloth-v3", image });
}

export async function uploadEnhanceImage(image: UploadableImage): Promise<string> {
  return uploadYouCamFile({ endpoint: "/s2s/v2.0/file/enhance", image });
}
