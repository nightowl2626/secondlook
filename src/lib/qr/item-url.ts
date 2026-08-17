export function buildPublicItemUrl(input: { appUrl: string; itemId: string }): string {
  const { appUrl, itemId } = input;

  if (!itemId || !itemId.trim()) {
    throw new Error("Item ID must not be blank.");
  }

  const origin = appUrl.replace(/\/+$/, "");
  let proto: string;
  try {
    proto = new URL(origin).protocol;
  } catch {
    throw new Error(`Invalid origin: "${appUrl}"`);
  }
  if (proto !== "http:" && proto !== "https:") {
    throw new Error(`Origin must use http or https, got "${proto}"`);
  }

  return `${origin}/items/${encodeURIComponent(itemId)}`;
}
