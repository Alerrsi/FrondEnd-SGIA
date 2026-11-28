import type { InvoiceIntake } from '@sgia/types';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Row } from '@/components/ui/row';
import { Section } from '@/components/ui/section';
import { StateMessage } from '@/components/ui/state-message';
import { formatIsoDate } from '@/lib/dates';
import { spacing } from '@/theme';

interface DraftListProps {
  intakes: InvoiceIntake[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** Borradores pendientes de revisar en la web. */
export function DraftList({ intakes, isLoading, isError, onRetry }: DraftListProps) {
  return (
    <Section title="Por revisar en la web" flush>
      {isLoading ? (
        <StateMessage kind="loading" />
      ) : isError ? (
        <StateMessage kind="error" title="No se pudieron cargar los borradores." actionLabel="Reintentar" onAction={onRetry} />
      ) : intakes.length === 0 ? (
        <StateMessage kind="empty" title="Sin borradores" />
      ) : (
        intakes.map((intake, index) => {
          const count = intake.raw_ocr_payload?.items.length ?? 0;
          const date = intake.received_at ?? intake.created_at;
          return (
            <Row key={intake.id} divider={index > 0}>
              <View style={styles.text}>
                <ThemedText variant="bodyMedium">Factura {intake.document_number ?? `sin número (#${intake.id})`}</ThemedText>
                <ThemedText variant="secondary">
                  {date ? `${formatIsoDate(date.slice(0, 10))} · ` : ''}
                  {count} {count === 1 ? 'ítem leído' : 'ítems leídos'}
                </ThemedText>
              </View>
            </Row>
          );
        })
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  text: { flex: 1, gap: spacing.xxs },
});
