import type { ConsignmentItem, ShopperMeasurements } from "@/types/inventory";

export type FitRating = "likely-too-small" | "close" | "comfortable" | "relaxed";

export type FitDimensionKey = "chest" | "waist" | "hips";

export type FitDimensionResult = {
  dimension: FitDimensionKey;
  bodyCm: number;
  garmentCircumferenceCm: number;
  easeCm: number;
  rating: FitRating;
};

export type FitEstimate =
  | {
      kind: "available";
      overall: "likely-tight" | "close-fit" | "likely-good" | "relaxed";
      dimensions: FitDimensionResult[];
    }
  | { kind: "insufficient-data" }
  | { kind: "unsupported"; reason: "shoes" };

const OUTERWEAR_CATEGORIES = new Set(["coat", "jacket", "blazer", "outerwear"]);

const DIMENSIONS: FitDimensionKey[] = ["chest", "waist", "hips"];

export function parseCm(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const normalized = value.replace(",", ".").replace(/\s*cm\s*$/i, "").trim();
  const num = parseFloat(normalized);
  return Number.isFinite(num) ? num : undefined;
}

function rateEase(easeCm: number, isOuterwear: boolean): FitRating {
  if (isOuterwear) {
    if (easeCm < 0) return "likely-too-small";
    if (easeCm < 8) return "close";
    if (easeCm <= 20) return "comfortable";
    return "relaxed";
  }
  if (easeCm < 0) return "likely-too-small";
  if (easeCm < 4) return "close";
  if (easeCm <= 12) return "comfortable";
  return "relaxed";
}

function overallRating(
  dimensions: FitDimensionResult[]
): "likely-tight" | "close-fit" | "likely-good" | "relaxed" {
  const ratings = dimensions.map((d) => d.rating);
  if (ratings.includes("likely-too-small")) return "likely-tight";
  if (ratings.includes("close")) return "close-fit";
  if (ratings.includes("comfortable")) return "likely-good";
  return "relaxed";
}

export function estimateFit(
  item: ConsignmentItem,
  shopper: ShopperMeasurements | undefined
): FitEstimate {
  if (item.vtoProvider === "youcam-shoes") {
    return { kind: "unsupported", reason: "shoes" };
  }

  const isOuterwear = OUTERWEAR_CATEGORIES.has(item.category.toLowerCase());
  const dimensionResults: FitDimensionResult[] = [];

  for (const dimension of DIMENSIONS) {
    const garmentFlatCm = parseCm(item.measurements?.[dimension]);
    const bodyCm = shopper?.[`${dimension}Cm` as keyof ShopperMeasurements];
    if (garmentFlatCm === undefined || bodyCm === undefined) continue;

    const garmentCircumferenceCm = garmentFlatCm * 2;
    const easeCm = garmentCircumferenceCm - bodyCm;
    const rating = rateEase(easeCm, isOuterwear);

    dimensionResults.push({ dimension, bodyCm, garmentCircumferenceCm, easeCm, rating });
  }

  if (dimensionResults.length === 0) {
    return { kind: "insufficient-data" };
  }

  return {
    kind: "available",
    overall: overallRating(dimensionResults),
    dimensions: dimensionResults,
  };
}
