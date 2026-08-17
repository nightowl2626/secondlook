import type { LocalReadiness } from "./types";

export type ImageFacts = {
  type: string;
  size: number;
  width: number;
  height: number;
};

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/heic", "image/heif", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024;
const MIN_LONG_EDGE = 512;

export function evaluateLocalReadiness(input: {
  image: ImageFacts | null;
  garmentCategory?: "upper_body" | "lower_body" | "full_body";
}): LocalReadiness {
  const { image, garmentCategory } = input;

  const imagePresent = image !== null;
  const supportedType = imagePresent && ACCEPTED_TYPES.includes(image!.type);
  const underSizeLimit = imagePresent && image!.size <= MAX_BYTES;
  const usableDimensions = imagePresent && Math.max(image!.width, image!.height) >= MIN_LONG_EDGE;
  const categorySelected = !!garmentCategory;

  const allPass = imagePresent && supportedType && underSizeLimit && usableDimensions && categorySelected;

  return {
    status: allPass ? "ready" : "retake",
    checks: { imagePresent, supportedType, underSizeLimit, usableDimensions, categorySelected },
    message: allPass ? "Input checks passed — ready for VTO." : undefined,
  };
}

export async function getImageFacts(file: File): Promise<ImageFacts> {
  const type = file.type;
  const size = file.size;
  const url = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ type, size, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ type, size, width: 0, height: 0 });
    };
    img.src = url;
  });
}
