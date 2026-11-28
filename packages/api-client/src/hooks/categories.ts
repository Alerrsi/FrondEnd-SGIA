import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CategoryPayload, CategoryQueryParams } from '@sgia/types';
import { createCategory, fetchCategories, updateCategory } from '../services/categories';

export const categoryKeys = {
  list: (params?: CategoryQueryParams) => ['categories', 'list', params] as const,
};

export function useCategories(params?: CategoryQueryParams) {
  return useQuery({
    queryKey: categoryKeys.list(params),
    queryFn: () => fetchCategories(params),
    placeholderData: keepPreviousData,
  });
}

/** Alta (sin `id`) o edición, incluida la baja lógica. */
export function useSaveCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id?: number; payload: CategoryPayload }) =>
      id ? updateCategory(id, payload) : createCategory(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });
}
