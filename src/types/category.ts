export interface CategoryRequest {
  name: string;
  slug?: string;
  description: string;
  image?: File | null;
  imageUrl?: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  message?: string;
  slug: string;
  description: string;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt?: string | Date | null;
}

export interface FormErrors {
  name: string;
  slug?: string;
  description: string;
  image?: string;
  imageUrl?: string;
}

export interface CategorysaleReport {
  categoryName: String;
  total: Number;
  percentage: Number;
}
