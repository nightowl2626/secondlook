export type ClothesGarmentCategory = "upper_body" | "lower_body" | "full_body";

export type VtoProvider = "youcam-clothes-v3" | "youcam-shoes";

export type CreateVtoResponse = {
  taskId: string;
};

export type VtoStatusResponse =
  | { status: "processing" }
  | { status: "success"; resultUrl: string }
  | { status: "error"; code?: string; message: string };

export type CreateVtoInput = {
  shopperFile: File;
  referenceImagePath: string;
  garmentCategory: ClothesGarmentCategory;
};
