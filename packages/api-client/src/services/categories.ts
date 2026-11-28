import type { Category, CategoryQueryParams, PaginatedResponse, CategoryPayload } from '@sgia/types';
import { get, patch, post } from '../http';

export async function fetchCategories(
  params?: CategoryQueryParams,
): Promise<PaginatedResponse<Category>> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== '') query.set(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value));
  }
  const qs = query.toString();
  const res = await get<{ data?: Category[]; meta?: Record<string, number> }>(
    `/categories${qs ? `?${qs}` : ''}`,
  );
  const data = res?.data ?? [];
  const meta = res?.meta ?? {};
  return {
    data,
    meta: {
      currentPage: meta.current_page ?? 1,
      lastPage: meta.last_page ?? 1,
      perPage: meta.per_page ?? (data.length || 15),
      total: meta.total ?? data.length,
    },
  };
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  const res = await post<CategoryPayload, { data: Category }>('/categories', payload);
  return res.data;
}

export async function updateCategory(id: number, payload: CategoryPayload): Promise<Category> {
  const res = await patch<CategoryPayload, { data: Category }>(`/categories/${id}`, payload);
  return res.data;
}
