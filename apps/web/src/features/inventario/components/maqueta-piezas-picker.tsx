import { useState } from 'react';
import { useEquipmentUnits, useProducts } from '@sgia/api-client';
import type { EquipmentUnit, Producto } from '@sgia/types';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { CODE_CHIP_CLASS, STATE_TEXT_CLASS } from '@/components/ui/typography';
import { cn } from '@/lib/cn';

type Kind = 'equipo' | 'insumo';

/**
 * Buscador de piezas de una maqueta: unidades de equipo disponibles o insumos activos con stock. No guarda nada:
 * avisa la elección con `onPickUnit` / `onPickSupply` (lo usan el alta de maquetas y la ficha de cada unidad).
 */
export function MaquetaPiezasPicker({
  onPickUnit,
  onPickSupply,
  excludeUnitIds = [],
  disabled = false,
  idPrefix,
}: {
  onPickUnit: (unit: EquipmentUnit) => void;
  onPickSupply: (product: Producto, quantity: number) => void;
  /** Unidades ya elegidas en esta u otra maqueta del formulario. */
  excludeUnitIds?: number[];
  disabled?: boolean;
  idPrefix: string;
}) {
  const [kind, setKind] = useState<Kind>('equipo');
  const [search, setSearch] = useState('');
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const term = search.trim();
  const searching = term.length >= 2;

  const units = useEquipmentUnits(
    { product_type: 'equipo', status: 'disponible', search: term, per_page: 8 },
    { enabled: searching && kind === 'equipo' },
  );
  const supplies = useProducts(
    { type: 'insumo', is_active: true, search: term, per_page: 8 },
    { enabled: searching && kind === 'insumo' },
  );

  const unitRows = (units.data?.data ?? []).filter((u) => !excludeUnitIds.includes(u.id));
  const supplyRows = (supplies.data?.data ?? []).filter((p) => (p.stock ?? 0) > 0);
  const loading = kind === 'equipo' ? units.isFetching : supplies.isFetching;
  const empty = kind === 'equipo' ? unitRows.length === 0 : supplyRows.length === 0;

  const tabClass = (active: boolean) =>
    cn(
      'h-8 flex-1 rounded px-3 text-[13px] font-medium',
      active
        ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100'
        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100',
    );

  return (
    <div className="flex flex-col gap-2">
      <div role="tablist" aria-label="Tipo de pieza" className="flex gap-1 rounded-md bg-zinc-100 p-0.5 dark:bg-zinc-900">
        {(['equipo', 'insumo'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={kind === k}
            className={tabClass(kind === k)}
            onClick={() => setKind(k)}
          >
            {k === 'equipo' ? 'Equipos' : 'Insumos'}
          </button>
        ))}
      </div>

      <input
        id={`${idPrefix}-search`}
        type="search"
        aria-label={kind === 'equipo' ? 'Buscar equipo disponible' : 'Buscar insumo'}
        className={FORM_CONTROL_CLASS}
        placeholder={kind === 'equipo' ? 'Código, serie o código de activo del equipo…' : 'Nombre o código del insumo…'}
        value={search}
        disabled={disabled}
        onChange={(e) => setSearch(e.target.value)}
      />

      {searching &&
        (loading ? (
          <p className={STATE_TEXT_CLASS}>Buscando…</p>
        ) : empty ? (
          <p className={STATE_TEXT_CLASS}>
            {kind === 'equipo' ? 'No hay equipos disponibles con ese código.' : 'No hay insumos con stock con ese nombre.'}
          </p>
        ) : kind === 'equipo' ? (
          <ul aria-label="Equipos disponibles" className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
            {unitRows.map((u) => (
              <li key={u.id} className="flex items-center gap-2 py-1.5 text-[13px]">
                <span className={CODE_CHIP_CLASS}>{u.code}</span>
                <span className="min-w-0 flex-1 truncate">{u.product?.name}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  aria-label={`Agregar ${u.code} a la maqueta`}
                  onClick={() => {
                    onPickUnit(u);
                    setSearch('');
                  }}
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  Agregar
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <ul aria-label="Insumos con stock" className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
            {supplyRows.map((p) => {
              const qty = quantities[p.id] ?? 1;
              const valid = Number.isInteger(qty) && qty >= 1 && qty <= p.stock;
              return (
                <li key={p.id} className="flex items-center gap-2 py-1.5 text-[13px]">
                  <span className="min-w-0 flex-1 truncate">
                    {p.nombre}
                    <span className="text-zinc-500 dark:text-zinc-400"> · {p.stock} en stock</span>
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={p.stock}
                    aria-label={`Cantidad de ${p.nombre}`}
                    className={cn(FORM_CONTROL_CLASS, 'w-20')}
                    value={qty}
                    disabled={disabled}
                    onChange={(e) => setQuantities((q) => ({ ...q, [p.id]: Number(e.target.value) }))}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled || !valid}
                    aria-label={`Agregar ${p.nombre} a la maqueta`}
                    onClick={() => {
                      onPickSupply(p, qty);
                      setSearch('');
                    }}
                  >
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    Agregar
                  </Button>
                </li>
              );
            })}
          </ul>
        ))}
    </div>
  );
}
