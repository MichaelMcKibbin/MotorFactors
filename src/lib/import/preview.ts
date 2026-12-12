import type { ExistingProduct, ImportRecord, Preview, PreviewRecord } from "./types";

export function createPreview(
  filename: string,
  records: ImportRecord[],
  warnings: string[],
  existing: ExistingProduct[],
): Preview {
  const byNumber = new Map(existing.map((product) => [product.partNumber, product]));
  const classified: PreviewRecord[] = records.map((record) => {
    const previous = byNumber.get(record.partNumber) ?? null;
    let status: PreviewRecord["status"];
    if (record.errors.length || !record.product) status = "REJECTED";
    else if (!previous) status = "NEW";
    else if (
      previous.description !== record.product.description ||
      previous.listPriceCents !== record.product.listPriceCents ||
      previous.stockQuantity !== record.product.stockQuantity
    ) status = "UPDATED";
    else status = "UNCHANGED";
    return { ...record, previous, status };
  });

  return {
    filename,
    records: classified,
    warnings,
    summary: {
      total: classified.length,
      new: classified.filter((r) => r.status === "NEW").length,
      updated: classified.filter((r) => r.status === "UPDATED").length,
      unchanged: classified.filter((r) => r.status === "UNCHANGED").length,
      rejected: classified.filter((r) => r.status === "REJECTED").length,
      warned: classified.filter((r) => r.warnings.length > 0).length,
    },
  };
}
