import type { InvoiceIntake } from '@sgia/types';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { spacing } from '@/theme';

/** Lo que leyó el OCR del borrador recién creado, y dónde seguir. */
export function UploadResult({ intake }: { intake: InvoiceIntake }) {
  const ocr = intake.raw_ocr_payload;
  const count = ocr?.items.length ?? 0;
  const read = Boolean(ocr?.ocr_available) && count > 0;

  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      <Badge tone={read ? 'ok' : 'warn'} label={read ? 'Borrador creado' : 'Borrador sin ítems leídos'} dot />
      {read ? (
        <>
          <ThemedText variant="body">
            Factura {intake.document_number ?? 'sin número leído'} · {count} {count === 1 ? 'ítem' : 'ítems'}
          </ThemedText>
          {ocr?.supplier_name && <ThemedText variant="secondary">{ocr.supplier_name}</ThemedText>}
        </>
      ) : (
        <ThemedText variant="secondary">
          La foto quedó guardada, pero no se pudo leer. Puedes ingresar los ítems en la web o tomar otra foto.
        </ThemedText>
      )}
      <ThemedText variant="secondary">Revísalo y confírmalo en la web: Compras, Facturas, Borradores.</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.xs },
});
