import { Image } from 'expo-image';
import { Camera, ImageIcon, ImagePlus, Trash2 } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/hooks/use-theme';
import { radius, spacing } from '@/theme';

interface PhotoPickerProps {
  /** Foto elegida; `null` muestra la zona vacía. */
  photo: { uri: string; size?: number } | null;
  /** Texto bajo el icono cuando no hay foto. */
  hint: string;
  /** Descripción accesible de la miniatura. */
  previewLabel: string;
  onCamera: () => void;
  onLibrary: () => void;
  onRemove?: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** Vista previa a lo ancho (para comprobar que una factura se lee). */
  large?: boolean;
  /** «Tomar foto» como acción principal de la pantalla. */
  primary?: boolean;
}

const formatSize = (bytes: number) =>
  bytes < 102_400 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Selector de fotos de la app, con el mismo lenguaje que el de la web: zona punteada, icono y vista previa. */
export function PhotoPicker({
  photo,
  hint,
  previewLabel,
  onCamera,
  onLibrary,
  onRemove,
  busy = false,
  disabled = false,
  large = false,
  primary = false,
}: PhotoPickerProps) {
  const theme = useTheme();
  const blocked = busy || disabled;

  return (
    <View style={[styles.zone, { borderColor: theme.line, backgroundColor: theme.bg }]}>
      {busy ? (
        <View style={styles.empty}>
          <ActivityIndicator color={theme.inkMuted} accessibilityLabel="Preparando la foto" />
          <ThemedText variant="secondary">Preparando la foto…</ThemedText>
        </View>
      ) : photo ? (
        <View style={large ? styles.column : styles.row}>
          <Image
            source={{ uri: photo.uri }}
            style={[large ? styles.large : styles.thumb, { borderColor: theme.line }]}
            contentFit={large ? 'contain' : 'cover'}
            accessibilityLabel={previewLabel}
          />
          <View style={styles.info}>
            <ThemedText variant="bodyMedium">Foto lista</ThemedText>
            {photo.size !== undefined && <ThemedText variant="secondary">{formatSize(photo.size)}</ThemedText>}
          </View>
          {onRemove && (
            <Button
              title="Quitar"
              variant="ghost"
              size="sm"
              onPress={onRemove}
              disabled={blocked}
              accessibilityHint="Quita la foto elegida"
              icon={(color) => <Trash2 size={16} color={color} aria-hidden />}
            />
          )}
        </View>
      ) : (
        <View style={styles.empty}>
          <ImagePlus size={28} color={theme.inkMuted} aria-hidden />
          <ThemedText variant="secondary" style={styles.center}>
            {hint}
          </ThemedText>
        </View>
      )}

      <View style={styles.actions}>
        <Button
          title={photo ? 'Otra foto' : 'Tomar foto'}
          variant={primary && !photo ? 'primary' : 'secondary'}
          onPress={onCamera}
          disabled={blocked}
          icon={(color) => <Camera size={16} color={color} aria-hidden />}
          style={styles.flex}
        />
        <Button
          title="Galería"
          variant="secondary"
          onPress={onLibrary}
          disabled={blocked}
          accessibilityHint="Elige una foto de la galería"
          icon={(color) => <ImageIcon size={16} color={color} aria-hidden />}
          style={styles.flex}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: { borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  empty: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.sm },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  column: { gap: spacing.sm },
  thumb: { width: 72, height: 72, borderWidth: 1, borderRadius: radius.md },
  large: { width: '100%', height: 320, borderWidth: 1, borderRadius: radius.md },
  info: { flex: 1, gap: spacing.xxs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
