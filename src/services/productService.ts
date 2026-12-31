import { api } from "./api";
import type { SingleResponse, MultipleResponse } from "../types/auth";
import type {
  ProductRequest,
  ProductResponse,
  PageResponse,
  ProductDto,
} from "../types/Product";
import type { ProductFilterResponse } from "../types/ProductFilter";
import { encryptData } from "../utils/decryptData";

export async function retrievedProduct(page: number, size: number) {
  return api<PageResponse<ProductResponse>>(
    `/product?page=${page}&size=${size}&status=true`,
    {
      method: "GET",
    },
  );
}
export async function getAllProduct(): Promise<
  SingleResponse<ProductResponse[]>
> {
  const response = await api<SingleResponse<ProductResponse[]>>(
    "/product/getAll",
    {
      method: "GET",
    },
  );
  return response;
}
export async function createProduct(productRequest: ProductRequest) {
  const formData = new FormData();

  formData.append("name", productRequest.name);
  formData.append("brandId", productRequest.brandId);
  formData.append("categoryId", productRequest.categoryId);
  formData.append("description", productRequest.description);

  productRequest.colourIds.forEach((id) => {
    formData.append("colourIds", id);
  });

  if (productRequest.image) {
    formData.append("image", productRequest.image);
  }

  const data = await api<SingleResponse<ProductResponse[]>>("/product", {
    method: "POST",
    body: formData,
  });
  return data;
}
export async function updateProduct(
  id: string,
  productDto: ProductDto | Partial<ProductDto>,
) {
  const data = await api<SingleResponse<ProductResponse>>(`/product/${id}`, {
    method: "PUT",
    body: JSON.stringify(productDto),
  });
  return data;
}

export async function searchProduct(productName: string) {
  return api<MultipleResponse<ProductResponse[]>>(
    `/product/search?name=${productName}&status=true`,
    {
      method: "GET",
    },
  );
}

export async function updateProductStatus(id: string) {
  const data = await api<SingleResponse<ProductResponse>>(`/product/${id}`, {
    method: "PATCH",
  });
  return data;
}

export async function filterProducts(
  search: string,
): Promise<ProductFilterResponse> {
  return api<ProductFilterResponse>(
    `/product/search?search=${encodeURIComponent(search)}`,
    {
      method: "GET",
    },
  );
}
