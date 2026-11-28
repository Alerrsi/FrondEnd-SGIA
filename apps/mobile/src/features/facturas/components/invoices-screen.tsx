import { useInvoiceIntakes } from '@sgia/api-client';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useAuth } from '@/features/auth/auth-context';
import { DraftList } from '@/features/facturas/components/draft-list';
import { InvoiceCapture } from '@/features/facturas/components/invoice-capture';

/** Única pantalla de DIR-01 en la app: fotografiar facturas y ver los borradores. */
export function InvoicesScreen() {
  const { logout } = useAuth();
  const drafts = useInvoiceIntakes({ status: 'borrador', per_page: 10 });

  return (
    <Screen refreshing={drafts.isRefetching} onRefresh={() => void drafts.refetch()}>
      <ScreenHeader
        title="Facturas"
        description="Fotografía la factura. Revísala y confírmala en la web."
        action={<Button title="Salir" variant="ghost" size="sm" onPress={() => void logout()} />}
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
