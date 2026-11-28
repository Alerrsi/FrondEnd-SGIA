import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { get, getBlob, post } from '../http';

export interface DemandRow {
  id: number;
  name: string;
  type: string;
  lent: number;
}

/** Foto subida del producto (descarga autenticada). */
export function useProductPhoto(id: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['products', 'photo', id],
    queryFn: () => getBlob(`/products/${id}/photo`),
    enabled: enabled && id !== undefined,
  });
}

export function useUploadProductPhoto() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { id: number; file: File }>({
    mutationFn: ({ id, file }) => {
      const form = new FormData();
      form.append('photo', file);
      return post<FormData, unknown>(`/products/${id}/photo`, form);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useLeastDemandedProducts(days = 180) {
  return useQuery({
    queryKey: ['products', 'least-demanded', days],
    queryFn: async () => (await get<{ data: DemandRow[] }>(`/products/least-demanded?days=${days}`)).data,
  });
}
