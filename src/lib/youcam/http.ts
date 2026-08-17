import { getServerEnv } from "../env";

export function getYouCamHeaders(): Record<string, string> {
  const { youcamApiKey } = getServerEnv();
  return {
    Authorization: `Bearer ${youcamApiKey}`,
    "Content-Type": "application/json",
  };
}

export function getYouCamBaseUrl(): string {
  return getServerEnv().youcamBaseUrl;
}

export async function youCamFetch(
  path: string,
  init: RequestInit
): Promise<Response> {
  const base = getYouCamBaseUrl();
  const url = `${base}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      ...getYouCamHeaders(),
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  return res;
}
