import { useUploadInvoiceIntake } from '@sgia/api-client';
import type { InvoiceIntake } from '@sgia/types';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { PhotoPicker } from '@/components/ui/photo-picker';
import { Section } from '@/components/ui/section';
import { UploadResult } from '@/features/facturas/components/upload-result';
import { prepareInvoicePhoto } from '@/features/facturas/lib/invoice-photo-io';
import { MAX_PHOTO_BYTES, type EvidencePhoto } from '@/features/novedades/lib/evidence-photo';
// En web, `toUploadFile` sale de la variante `.web` del mismo módulo.
import { toUploadFile } from '@/features/novedades/lib/evidence-photo-io';
import { requestErrorMessage } from '@/lib/request-error';
import { OfflineNote } from '@/features/conexion/offline-note';
import { useOnline } from '@/features/conexion/use-online';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };

/** Tomar o elegir la foto de una factura y enviarla: crea un borrador, sin tocar stock ni presupuesto. */
export function InvoiceCapture() {
  const online = useOnline();
  const upload = useUploadInvoiceIntake();
  const [photo, setPhoto] = useState<EvidencePhoto | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<InvoiceIntake | null>(null);

  const choose = async (source: 'camera' | 'library') => {
    setError(null);
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError('Sin acceso a la cámara. Permítelo en los ajustes o elige una foto.');
        return;
      }
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
        : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;

    setPreparing(true);
    try {
      const next = await prepareInvoicePhoto(asset);
      if (next.size !== undefined && next.size > MAX_PHOTO_BYTES) {
        setError('La foto supera los 10 MB. Toma otra con menos resolución.');
        return;
      }
      setPhoto(next);
      setCreated(null);
    } catch {
      setError('No se pudo usar la foto. Inténtalo de nuevo.');
    } finally {
      setPreparing(false);
    }
  };

  const send = async () => {
    if (!photo) return;
    setError(null);
    try {
      setCreated(await upload.mutateAsync({ file: toUploadFile(photo) }));
      setPhoto(null);
    } catch (cause) {
      setError(requestErrorMessage(cause));
    }
  };

  return (
    <Section title="Nueva factura" description="Encuadra la hoja completa, plana y con buena luz.">
      <PhotoPicker
        large
        primary
        photo={photo}
        hint="Fotografía la factura completa o elígela de la galería."
        previewLabel="Foto de la factura"
        busy={preparing}
        disabled={upload.isPending}
        onCamera={() => void choose('camera')}
        onLibrary={() => void choose('library')}
        onRemove={() => setPhoto(null)}
      />

      {photo && !preparing && (
        <>
          <Button title="Enviar factura" onPress={() => void send()} loading={upload.isPending} disabled={!online} />
          <OfflineNote />
          {upload.isPending && <ThemedText variant="secondary">Leyendo la factura, puede tardar unos segundos…</ThemedText>}
        </>
      )}

      {error && (
        <ThemedText variant="secondary" tone="danger" accessibilityRole="alert">
          {error}
        </ThemedText>
      )}

      {created && <UploadResult intake={created} />}
    </Section>
  );
}
