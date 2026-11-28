import { useUploadInvoiceIntake } from '@sgia/api-client';
import type { InvoiceIntake } from '@sgia/types';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImageIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Section } from '@/components/ui/section';
import { UploadResult } from '@/features/facturas/components/upload-result';
import { prepareInvoicePhoto } from '@/features/facturas/lib/invoice-photo-io';
import { MAX_PHOTO_BYTES, type EvidencePhoto } from '@/features/novedades/lib/evidence-photo';
// En web, `toUploadFile` sale de la variante `.web` del mismo módulo.
import { toUploadFile } from '@/features/novedades/lib/evidence-photo-io';
import { useTheme } from '@/hooks/use-theme';
import { requestErrorMessage } from '@/lib/request-error';
import { radius, spacing } from '@/theme';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };

/** Tomar o elegir la foto de una factura y enviarla: crea un borrador, sin tocar stock ni presupuesto. */
export function InvoiceCapture() {
  const theme = useTheme();
  const upload = useUploadInvoiceIntake();
  const [photo, setPhoto] = useState<EvidencePhoto | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<InvoiceIntake | null>(null);
  const busy = preparing || upload.isPending;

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
      <View style={styles.actions}>
        <Button
          title="Tomar foto"
          variant={photo ? 'secondary' : 'primary'}
          onPress={() => void choose('camera')}
          disabled={busy}
          icon={(color) => <Camera size={16} color={color} aria-hidden />}
          style={styles.flex}
        />
        <Button
          title="Galería"
          variant="secondary"
          onPress={() => void choose('library')}
          disabled={busy}
          icon={(color) => <ImageIcon size={16} color={color} aria-hidden />}
          style={styles.flex}
        />
      </View>

      {preparing && <ActivityIndicator color={theme.inkMuted} accessibilityLabel="Preparando la foto" />}

      {photo && !preparing && (
        <>
          <Image
            source={{ uri: photo.uri }}
            style={[styles.preview, { borderColor: theme.line }]}
            contentFit="contain"
            accessibilityLabel="Foto de la factura"
          />
          <Button title="Enviar factura" onPress={() => void send()} loading={upload.isPending} />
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

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  preview: { width: '100%', height: 320, borderWidth: 1, borderRadius: radius.md },
});
