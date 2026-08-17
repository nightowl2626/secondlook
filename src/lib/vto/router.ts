import type { ConsignmentItem, VtoProvider } from "@/types/inventory";

export type VtoRoute =
  | {
      provider: "youcam-clothes-v3";
      garmentCategory: "upper_body" | "lower_body" | "full_body";
    }
  | {
      provider: "youcam-shoes";
      gender: "female" | "male";
      style: "random";
    };

export function getVtoRoute(item: ConsignmentItem): VtoRoute {
  if (item.vtoProvider === "youcam-clothes-v3") {
    if (!item.garmentCategory) {
      throw new Error(
        `Item "${item.id}" uses youcam-clothes-v3 but is missing garmentCategory`
      );
    }
    return { provider: "youcam-clothes-v3", garmentCategory: item.garmentCategory };
  }

  if (item.vtoProvider === "youcam-shoes") {
    if (!item.shoesConfig) {
      throw new Error(
        `Item "${item.id}" uses youcam-shoes but is missing shoesConfig`
      );
    }
    return {
      provider: "youcam-shoes",
      gender: item.shoesConfig.gender,
      style: item.shoesConfig.style,
    };
  }

  throw new Error(`Unsupported VTO provider: "${item.vtoProvider as string}"`);
}

export function getVtoProvider(item: ConsignmentItem): VtoProvider {
  return getVtoRoute(item).provider;
}
