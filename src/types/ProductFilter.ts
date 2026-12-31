export interface ProductFilterResponse {
  success: boolean;
  status: number;
  message: string;
  content: Product[];
  number: number;
  size: number;
  totalPage: number;
  totalElements: number;
  hasNext: boolean;
  hasPrevious: boolean;
  timeStamp: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  availableStock: number;
  salePrice: number;
  discountPrice: number | null;
  brandId: string;
  brandName: string;
  colourIds: string[] | null;
  colourDto: Colour[];
  productImages: ProductImage[];
  categoryId: string;
  categoryName: string;
  isActive: boolean;
  thumbnail: string;
  createdDate: string;
  updatedAt: string;
}

export interface Colour {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  isActive: boolean | null;
  createdAt: string;
  updatedAt: string;
}
