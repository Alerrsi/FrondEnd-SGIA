import type { ImportPayload, ImportPreview, ImportResult } from '@sgia/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { importProducts, previewProductImport } from '../services/product-import';

export function usePreviewProductImport() {
  return useMutation<ImportPreview, Error, ImportPayload>({ mutationFn: previewProductImport });
}

export function useImportProducts() {
  const queryClient = useQueryClient();
  return useMutation<ImportResult, Error, ImportPayload>({
    mutationFn: importProducts,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  });
}
