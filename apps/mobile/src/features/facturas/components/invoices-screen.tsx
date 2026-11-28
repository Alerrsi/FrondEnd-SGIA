import { useInvoiceIntakes } from '@sgia/api-client';

import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { AccountButton } from '@/features/cuenta/components/account-button';
import { DraftList } from '@/features/facturas/components/draft-list';
import { InvoiceCapture } from '@/features/facturas/components/invoice-capture';

/** Única pantalla de DIR-01 en la app: fotografiar facturas y ver los borradores. */
export function InvoicesScreen() {
  const drafts = useInvoiceIntakes({ status: 'borrador', per_page: 10 });

  return (
    <Screen refreshing={drafts.isRefetching} onRefresh={() => void drafts.refetch()}>
      <ScreenHeader
        title="Facturas"
        description="Fotografía la factura. Revísala y confírmala en la web."
        action={<AccountButton />}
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
