import type { ConsignmentItem } from "@/types/inventory";
import type { ItemAnalysis, ItemAnalysisField } from "@/lib/openrouter/item-analysis";

type FieldRule = { min: number; source?: "visible_text" };

const FIELD_RULES: Record<ItemAnalysisField, FieldRule> = {
  name: { min: 0.80 },
  category: { min: 0.80 },
  color: { min: 0.80 },
  material: { min: 0.85 },
  brand: { min: 0.90, source: "visible_text" },
  labelSize: { min: 0.90, source: "visible_text" },
};

const ITEM_FIELD_MAP: Partial<Record<ItemAnalysisField, keyof ConsignmentItem>> = {
  name: "name",
  category: "category",
  color: "color",
  material: "material",
  brand: "brand",
  labelSize: "labelSize",
};

function isBlank(value: unknown): boolean {
  return !value || (typeof value === "string" && value.trim() === "");
}

export function buildAnalysisAutofillPatch(
  item: ConsignmentItem,
  analysis: ItemAnalysis
): {
  patch: Partial<ConsignmentItem>;
  appliedFields: ItemAnalysisField[];
} {
  const patch: Partial<ConsignmentItem> = {};
  const appliedFields: ItemAnalysisField[] = [];

  for (const field of Object.keys(FIELD_RULES) as ItemAnalysisField[]) {
    const suggestion = analysis[field];
    if (!suggestion) continue;

    const rule = FIELD_RULES[field];
    if (suggestion.confidence < rule.min) continue;
    if (rule.source && suggestion.source !== rule.source) continue;

    const itemKey = ITEM_FIELD_MAP[field];
    if (!itemKey) continue;

    if (!isBlank(item[itemKey])) continue;

    const normalizedValue =
      field === "category"
        ? suggestion.value.trim().toLowerCase()
        : suggestion.value.trim();

    (patch as Record<string, string>)[itemKey] = normalizedValue;
    appliedFields.push(field);
  }

  return { patch, appliedFields };
}
