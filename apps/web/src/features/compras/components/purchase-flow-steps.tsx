import { PurchaseFlowStep } from '@/features/compras/components/purchase-flow-step';
import { FLOW_STEPS } from '@/features/compras/lib/purchase-flow';

/** Las 5 etapas del flujo de compras como un solo tramo continuo (en móvil, en columna). */
export function PurchaseFlowSteps() {
  return (
    <ol className="cell-grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
      {FLOW_STEPS.map((step) => (
        <li key={step.status}>
          <PurchaseFlowStep {...step} />
        </li>
      ))}
    </ol>
  );
}
