import { useLeastDemandedProducts } from '@sgia/api-client';

/** Productos menos demandados en préstamos durante los últimos seis meses (REQ-14). */
export function LeastDemandedCard() {
  const { data, isError } = useLeastDemandedProducts();

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-medium">Productos menos demandados</h2>
      <p className="mb-2 text-[13px] text-zinc-500 dark:text-zinc-400">Unidades prestadas en los últimos 180 días.</p>
      {isError && <p className="text-[13px] text-danger">No se pudo cargar la lista.</p>}
      <ol className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {data?.map((product) => (
          <li key={product.id} className="flex justify-between gap-3 py-1.5 text-[13px]">
            <span className="min-w-0 truncate">{product.name}</span>
            <span className="font-mono">{product.lent}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
