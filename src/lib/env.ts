import "server-only";

export type ServerEnv = {
  youcamApiKey: string;
  youcamBaseUrl: string;
};

export function getServerEnv(): ServerEnv {
  const key = process.env.YOUCAM_API_KEY;
  if (!key) {
    throw new Error("Missing required environment variable: YOUCAM_API_KEY");
  }
  return {
    youcamApiKey: key,
    youcamBaseUrl:
      process.env.YOUCAM_API_BASE_URL ?? "https://yce-api-01.makeupar.com",
  };
}

export type OpenRouterEnv = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

export function getOpenRouterEnv(): OpenRouterEnv {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error("Missing required environment variable: OPENROUTER_API_KEY");
  }
  const model = process.env.OPENROUTER_NANOBANANA_MODEL;
  if (!model) {
    throw new Error("Missing required environment variable: OPENROUTER_NANOBANANA_MODEL");
  }
  return {
    apiKey: key,
    baseUrl: process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
    model,
  };
}

export type OpenRouterVisionEnv = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

export function getOpenRouterVisionEnv(): OpenRouterVisionEnv {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error("Missing required environment variable: OPENROUTER_API_KEY");
  }
  const model = process.env.OPENROUTER_VISION_MODEL;
  if (!model) {
    throw new Error("Missing required environment variable: OPENROUTER_VISION_MODEL");
  }
  return {
    apiKey: key,
    baseUrl: process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
    model,
  };
}
