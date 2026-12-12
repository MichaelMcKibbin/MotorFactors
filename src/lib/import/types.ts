export interface Product {
  partNumber: string;
  description: string;
  listPriceCents: number;
  stockQuantity: number;
}

export interface ExistingProduct extends Product {
  id: string;
  updatedAt: string;
}

export interface ImportRecord {
  recordNumber: number;
  partNumber: string;
  product: Product | null;
  errors: string[];
  warnings: string[];
}

export interface PreviewRecord extends ImportRecord {
  status: "NEW" | "UPDATED" | "UNCHANGED" | "REJECTED";
  previous: ExistingProduct | null;
}

export interface Preview {
  filename: string;
  records: PreviewRecord[];
  warnings: string[];
  summary: {
    total: number;
    new: number;
    updated: number;
    unchanged: number;
    rejected: number;
    warned: number;
  };
}
