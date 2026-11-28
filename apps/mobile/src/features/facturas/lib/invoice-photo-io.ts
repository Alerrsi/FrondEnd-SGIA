import { File as DeviceFile } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';

import type { EvidencePhoto } from '@/features/novedades/lib/evidence-photo';

// Más resolución que la evidencia de novedades: el OCR necesita leer letra pequeña.
const MAX_SIDE_PX = 2400;
const JPEG_QUALITY = 0.85;

/** Deja la foto de la factura en JPEG (también convierte HEIC) y la reduce si es muy grande. */
export async function prepareInvoicePhoto(asset: ImagePickerAsset): Promise<EvidencePhoto> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_SIDE_PX) {
    context.resize(asset.width >= asset.height ? { width: MAX_SIDE_PX } : { height: MAX_SIDE_PX });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
  const file = new DeviceFile(saved.uri);

  return { uri: saved.uri, name: file.name, type: 'image/jpeg', size: file.size };
}
