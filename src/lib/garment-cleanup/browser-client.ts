export async function requestGarmentCleanup(input: {
  imageFile: File;
}): Promise<{ dataUrl: string }> {
  const form = new FormData();
  form.append("image", input.imageFile);

  const res = await fetch("/api/openrouter/garment-cleanup", {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const detail = (body as { error?: string }).error ?? "";
    throw new Error(`Garment cleanup failed (${res.status})${detail ? `: ${detail}` : ""}`);
  }

  const json = (await res.json()) as { dataUrl?: string };
  if (!json.dataUrl) {
    throw new Error("Garment cleanup response missing dataUrl");
  }
  return { dataUrl: json.dataUrl };
}
