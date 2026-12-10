import { ListOrdered, ShoppingBag, SquareStack } from 'lucide-react';

import { CellGrid } from '@/components/ui/cell-grid';
import { ModuleGrid } from '@/components/ui/module-grid';
import { PageHeader } from '@/components/ui/page-header';
import { SectionTitle } from '@/components/ui/section-title';
import { useAuth } from '@/features/auth/context/auth-context';
import { canAccessRoute } from '@/features/auth/types/roles';
import { PurchaseFlowSteps } from '@/features/compras/components/purchase-flow-steps';
import { purchaseLinksFor } from '@/features/compras/lib/purchase-nav';
import { CriticalStockTask } from '@/features/inicio/components/critical-stock-task';

export default function ComprasHubPage() {
  const { user } = useAuth();
  const canSeeRequests = user ? canAccessRoute(user.rol, '/compras/solicitudes') : false;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={ShoppingBag}
        title="Compras"
        description="Solicitud → envío por áreas → cotizaciones (mín. 3) → orden de compra → factura."
      />

      {canSeeRequests && (
        <section className="flex flex-col gap-3" aria-label="Etapas del flujo de compras">
          <SectionTitle icon={ListOrdered}>Etapas del flujo</SectionTitle>
          <PurchaseFlowSteps />
          <CellGrid columns={1}>
            <CriticalStockTask description="Productos bajo el mínimo para incluir en una nueva solicitud." />
          </CellGrid>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle icon={SquareStack}>Módulos</SectionTitle>
        <ModuleGrid links={purchaseLinksFor(user?.rol)} />
      </section>
    </div>
  );
}
