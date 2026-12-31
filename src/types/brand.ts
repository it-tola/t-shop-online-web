export interface BrandRequest {
  name: string;
  slug: string;
  description: string;
}

export interface BrandResponse {
  name: string;
  slug: string;
  description: string;
  id: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  message: string;
}

export interface FormErrors {
  name: string;
  slug: string;
  description: string;
}
