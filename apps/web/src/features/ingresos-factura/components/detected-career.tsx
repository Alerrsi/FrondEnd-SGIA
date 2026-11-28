import { useCareers } from '@sgia/api-client';

/** Qué carrera reconoció el lector, y si tiene presupuesto este año. */
export function DetectedCareer({ careerId, hasBudget }: { careerId: number; hasBudget: boolean }) {
  const { data } = useCareers();
  const careers = Array.isArray(data) ? data : (data?.data ?? []);
  const name = careers.find((c) => c.id === careerId)?.name ?? `#${careerId}`;

  return (
    <p className="text-[13px] text-zinc-700 dark:text-zinc-300">
      Detectada por el lector: <strong className="font-medium">{name}</strong>
      {hasBudget ? '. Puedes cambiar el presupuesto.' : '. No tiene presupuesto este año: elige otro.'}
    </p>
  );
}
