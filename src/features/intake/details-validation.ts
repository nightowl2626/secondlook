import type { ConsignmentItem } from "@/types/inventory";

export function validateDetails(item: ConsignmentItem): string[] {
  const errors: string[] = [];
  if (!item.id.trim()) errors.push("Inventory ID is required.");
  if (!item.name.trim()) errors.push("Item name is required.");
  if (!item.category.trim()) errors.push("Category is required.");
  if (!item.labelSize.trim()) errors.push("Label size is required.");
  if (!(item.sellingPrice > 0)) errors.push("Selling price must be greater than 0.");
  if (!item.currency.trim()) errors.push("Currency is required.");
  if (!item.consignorNumber?.trim()) errors.push("Consignor number is required.");
  return errors;
}
