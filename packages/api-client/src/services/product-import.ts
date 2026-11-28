import type { ImportPayload, ImportPreview, ImportResult } from '@sgia/types';
import { post } from '../http';

export function previewProductImport(payload: ImportPayload): Promise<ImportPreview> {
  return post<ImportPayload, ImportPreview>('/products/import/preview', payload);
}

export function importProducts(payload: ImportPayload): Promise<ImportResult> {
  return post<ImportPayload, ImportResult>('/products/import', payload);
}
