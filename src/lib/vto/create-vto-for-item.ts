import type { ConsignmentItem, VtoProvider } from "@/types/inventory";
import type { VtoStatusResponse } from "@/lib/youcam/types";
import { createClothesVtoFromFiles, createClothesVto, getVtoStatus } from "./browser-client";
import { createShoesVto, getShoesVtoStatus } from "./shoes-browser-client";
import { getVtoRoute } from "./router";

export async function createVtoForItem(input: {
  item: ConsignmentItem;
  shopperFile: File;
  referenceBlob?: Blob;
}): Promise<{ taskId: string; provider: VtoProvider }> {
  const { item, shopperFile, referenceBlob } = input;
  const route = getVtoRoute(item);

  if (route.provider === "youcam-clothes-v3") {
    let taskId: string;
    if (referenceBlob) {
      ({ taskId } = await createClothesVtoFromFiles({
        sourceFile: shopperFile,
        referenceFile: referenceBlob,
        garmentCategory: route.garmentCategory,
      }));
    } else {
      ({ taskId } = await createClothesVto({
        shopperFile,
        referenceImagePath: item.vtoReferenceImage,
        garmentCategory: route.garmentCategory,
      }));
    }
    return { taskId, provider: "youcam-clothes-v3" };
  }

  if (route.provider === "youcam-shoes") {
    const { taskId } = await createShoesVto({
      shopperFile,
      referenceImagePath: item.vtoReferenceImage,
      gender: route.gender,
      style: route.style,
    });
    return { taskId, provider: "youcam-shoes" };
  }

  throw new Error(`Unsupported VTO provider: "${(route as { provider: string }).provider}"`);
}

export async function getVtoStatusForProvider(input: {
  provider: VtoProvider;
  taskId: string;
}): Promise<VtoStatusResponse> {
  if (input.provider === "youcam-clothes-v3") {
    return getVtoStatus(input.taskId);
  }
  if (input.provider === "youcam-shoes") {
    return getShoesVtoStatus(input.taskId);
  }
  throw new Error(`Unsupported VTO provider for status: "${input.provider}"`);
}
