import { api } from "./api";
import type {
  CategoryRequest,
  CategoryResponse,
  CategorysaleReport,
} from "../types/category";
import type { SingleResponse } from "../types/auth";
import { decryptResponse } from "../utils/decryptData";

export async function getCategory(): Promise<
  SingleResponse<CategoryResponse[]>
> {
  const data = await api<SingleResponse<CategoryResponse[]>>(
    "/category?status=true",
    {
      method: "GET",
    },
  );
  return data;
}

export async function getAllCategory(): Promise<
  SingleResponse<CategoryResponse[]>
> {
  try {
    const data = await api<SingleResponse<CategoryResponse[]>>(
      "/category/getAll",
      {
        method: "GET",
      },
    );
    return decryptResponse<SingleResponse<CategoryResponse[]>>(data);
  } catch (_) {
    // Fallback to /category if /category/getAll returns 404
    const fallbackData = await api<SingleResponse<CategoryResponse[]>>(
      "/category",
      {
        method: "GET",
      },
    );
    return decryptResponse<SingleResponse<CategoryResponse[]>>(fallbackData);
  }
}

export async function create(
  categoryRequest: CategoryRequest,
): Promise<SingleResponse<CategoryResponse>> {
  if (categoryRequest.image instanceof File) {
    const formData = new FormData();
    formData.append("name", categoryRequest.name);
    formData.append("description", categoryRequest.description);
    if (categoryRequest.slug) {
      formData.append("slug", categoryRequest.slug);
    }
    formData.append("image", categoryRequest.image);
    formData.append("file", categoryRequest.image);

    return await api<SingleResponse<CategoryResponse>>("/category", {
      method: "POST",
      body: formData,
    });
  }

  const payload: any = {
    name: categoryRequest.name,
    description: categoryRequest.description,
  };
  if (categoryRequest.slug) payload.slug = categoryRequest.slug;
  if (categoryRequest.imageUrl) payload.imageUrl = categoryRequest.imageUrl;

  const data = await api<SingleResponse<CategoryResponse>>("/category", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}

export async function updateCategory(
  id: string,
  categoryRequest: CategoryRequest,
): Promise<SingleResponse<CategoryResponse>> {
  const cleanId = encodeURIComponent(String(id || "").trim());

  if (categoryRequest.image instanceof File) {
    const formData = new FormData();
    formData.append("name", categoryRequest.name);
    formData.append("description", categoryRequest.description);
    if (categoryRequest.slug) {
      formData.append("slug", categoryRequest.slug);
    }
    formData.append("image", categoryRequest.image);
    formData.append("file", categoryRequest.image);

    return await api<SingleResponse<CategoryResponse>>(`/category/${cleanId}`, {
      method: "PUT",
      body: formData,
    });
  }

  const payload: any = {
    name: categoryRequest.name,
    description: categoryRequest.description,
  };
  if (categoryRequest.slug) payload.slug = categoryRequest.slug;
  if (categoryRequest.imageUrl) payload.imageUrl = categoryRequest.imageUrl;

  return await api<SingleResponse<CategoryResponse>>(`/category/${cleanId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteCategory(
  id: string,
): Promise<SingleResponse<void>> {
  const cleanId = encodeURIComponent(String(id || "").trim());
  return await api<SingleResponse<void>>(`/category/${cleanId}`, {
    method: "DELETE",
  });
}

export async function updateCategoryStatus(id: string) {
  return await api<SingleResponse<CategoryResponse>>(`/category/${id}`, {
    method: "PATCH",
  });
}

export async function categorySaleReport(): Promise<
  SingleResponse<CategorysaleReport[]>
> {
  return await api<SingleResponse<CategorysaleReport[]>>(
    "/category-percentage",
    {
      method: "GET",
    },
  );
}
