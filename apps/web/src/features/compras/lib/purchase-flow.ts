import { PurchaseRequestStatus } from '@sgia/types';

import type { PurchaseFlowStepProps } from '@/features/compras/components/purchase-flow-step';

/** Etapas del flujo de compras; cada una es el estado de solicitud que espera esa acción. */
export const FLOW_STEPS: PurchaseFlowStepProps[] = [
  {
    number: 1,
    title: 'Solicitud',
    description: 'Productos, cantidades y presupuesto; la aprueba el director.',
    status: PurchaseRequestStatus.BORRADOR,
    pendingLabel: 'por aprobar',
  },
  {
    number: 2,
    title: 'Envío por áreas',
    description: 'Correo a los proveedores activos de las áreas elegidas.',
    status: PurchaseRequestStatus.APROBADA,
    pendingLabel: 'por enviar',
  },
  {
    number: 3,
    title: 'Cotizaciones',
    description: 'Se suben las recibidas; con 3 o más se elige una.',
    status: PurchaseRequestStatus.ENVIADA,
    pendingLabel: 'esperando cotizaciones',
  },
  {
    number: 4,
    title: 'Orden de compra',
    description: 'Se sube la OC emitida y se reserva el presupuesto.',
    status: PurchaseRequestStatus.COTIZADA,
    pendingLabel: 'por subir OC',
  },
  {
    number: 5,
    title: 'Factura',
    description: 'Ingresa el stock y consume lo facturado.',
    status: PurchaseRequestStatus.CON_OC,
    pendingLabel: 'esperando factura',
  },
];

export function flowStepFor(status: string): PurchaseFlowStepProps | undefined {
  return FLOW_STEPS.find((step) => step.status === status);
}
