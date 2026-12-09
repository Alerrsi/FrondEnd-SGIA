import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { useRef } from 'react';
import { Linking, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { SheetHeader } from '@/components/ui/sheet-header';
import { StateMessage } from '@/components/ui/state-message';
import { useTheme } from '@/hooks/use-theme';
import { radius, scrim, spacing } from '@/theme';

/** Las etiquetas de SGIA son Code128; QR y Code39 por si la etiqueta es de otra fuente. */
const BARCODE_TYPES: BarcodeType[] = ['code128', 'code39', 'qr'];

interface CodeScannerProps {
  visible: boolean;
  onClose: () => void;
  /** Código leído, sin espacios a los lados. Se llama una sola vez por apertura. */
  onScan: (code: string) => void;
}

/** Hoja con la cámara trasera para leer la etiqueta de un equipo (`EQP-AP-012456-01`). */
export function CodeScanner({ visible, onClose, onScan }: CodeScannerProps) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {visible && <ScannerBody onClose={onClose} onScan={onScan} />}
    </Modal>
  );
}

function ScannerBody({ onClose, onScan }: Omit<CodeScannerProps, 'visible'>) {
  const theme = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  // La cámara entrega el mismo código varias veces por segundo: solo vale la primera lectura.
  const done = useRef(false);

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: theme.bg }]}>
      <SheetHeader title="Escanear código" onClose={onClose} closeLabel="Cerrar escáner" />
      {!permission ? (
        <StateMessage kind="loading" title="Abriendo la cámara…" />
      ) : !permission.granted ? (
        <StateMessage
          kind="empty"
          title="Sin acceso a la cámara"
          description="Permite el uso de la cámara para leer la etiqueta del equipo, o escribe el código a mano."
          actionLabel={permission.canAskAgain ? 'Permitir cámara' : 'Abrir ajustes'}
          onAction={() => void (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
        />
      ) : (
        <View style={styles.fill}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
            onBarcodeScanned={({ data }) => {
              const code = data.trim();
              if (done.current || !code) return;
              done.current = true;
              onScan(code);
            }}
          />
          <View pointerEvents="none" style={styles.overlay}>
            <View style={[styles.frame, { borderColor: theme.surface }]} />
            <View style={[styles.hint, { backgroundColor: scrim }]}>
              <ThemedText variant="bodyMedium" style={{ color: theme.surface }}>
                Apunta a la etiqueta del equipo.
              </ThemedText>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  // Guía horizontal: las etiquetas de equipo son códigos de barras alargados.
  frame: { width: '80%', aspectRatio: 2.4, borderWidth: 2, borderRadius: radius.lg, borderCurve: 'continuous' },
  hint: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.full },
});
