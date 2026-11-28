import { useInvoiceIntakes } from '@sgia/api-client';

import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { DraftList } from '@/features/facturas/components/draft-list';
import { InvoiceCapture } from '@/features/facturas/components/invoice-capture';

/** Pestaña principal de DIR-01: fotografiar facturas y ver los borradores. */
export function InvoicesScreen() {
  const drafts = useInvoiceIntakes({ status: 'borrador', per_page: 10 });

  return (
    <Screen refreshing={drafts.isRefetching} onRefresh={() => void drafts.refetch()}>
      <ScreenHeader
        title="Facturas"
        description="Fotografía la factura. Revísala y confírmala en la web."
      />
      <InvoiceCapture />
      <DraftList
        intakes={drafts.data?.data ?? []}
        isLoading={drafts.isLoading}
        isError={drafts.isError}
        onRetry={() => void drafts.refetch()}
      />
    </Screen>
  );
}
