import type { AnnualBudget, BudgetSummaryRow } from '@sgia/types';

import { formatCLP } from '@/features/compras/lib/format';

/**
 * Nombre del presupuesto. El presupuesto se asigna por área: si la carrera tiene área se muestra el área
 * (`Informática, Ciberseguridad y Telecomunicaciones`); si no, la carrera con su código (`ISD · …`).
 * shortcut: el modelo sigue ligado a una carrera; dos presupuestos del mismo área y año se verían iguales.
 */
export function careerLabel(
  budget: Pick<AnnualBudget | BudgetSummaryRow, 'career' | 'career_id'>,
): string {
  const career = budget.career;
  if (!career) return `Carrera #${budget.career_id}`;
  if (career.area) return career.area;
  return career.code ? `${career.code} · ${career.name}` : career.name;
}

/** Etiqueta de un presupuesto para selectores: carrera, año y monto libre. */
export function budgetOptionLabel(budget: AnnualBudget): string {
  return `${careerLabel(budget)} · ${budget.year} — libre ${formatCLP(budget.free_amount)}`;
}
