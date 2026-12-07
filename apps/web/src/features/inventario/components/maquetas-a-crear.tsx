import { useState } from 'react';
import type { EquipmentUnit, Producto } from '@sgia/types';
import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { FORM_CONTROL_CLASS } from '@/components/ui/form-control';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { cn } from '@/lib/cn';

import { codigoActivoField } from '../lib/producto-form-schema';

import { MaquetaPiezasList, type MaquetaPieza } from './maqueta-piezas-list';
import { MaquetaPiezasPicker } from './maqueta-piezas-picker';

export interface MaquetaDraft {
  key: string;
  /** Código de activo propio de esta maqueta (opcional). */
  codigoActivo: string;
  equipos: EquipmentUnit[];
  insumos: Array<{ product: Producto; quantity: number }>;
}

let nextKey = 0;
export const newMaquetaDraft = (): MaquetaDraft => ({ key: `maqueta-${++nextKey}`, codigoActivo: '', equipos: [], insumos: [] });

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Mensaje de error del código de activo de una maqueta, o `undefined` si está vacío o es válido. */
export const assetError = (code: string): string | undefined =>
  code.trim() ? codigoActivoField.safeParse(code.trim().toUpperCase()).error?.issues[0]?.message : undefined;

const brandModel = (brand?: string | null, model?: string | null) => [brand, model].filter(Boolean).join(' · ') || undefined;

/**
 * Alta de maquetas: cada maqueta (una unidad) lleva sus propios equipos e insumos. Una unidad de equipo elegida en
 * una maqueta no se ofrece en las otras; el backend valida disponibilidad y stock al guardar.
 */
export function MaquetasACrear({
  drafts,
  onChange,
  disabled = false,
}: {
  drafts: MaquetaDraft[];
  onChange: (drafts: MaquetaDraft[]) => void;
  disabled?: boolean;
}) {
  const [activeKey, setActiveKey] = useState<string | null>(drafts[0]?.key ?? null);
  const chosenUnitIds = drafts.flatMap((d) => d.equipos.map((u) => u.id));

  const update = (key: string, change: (d: MaquetaDraft) => MaquetaDraft) =>
    onChange(drafts.map((d) => (d.key === key ? change(d) : d)));

  const addUnit = (key: string, unit: EquipmentUnit) => update(key, (d) => ({ ...d, equipos: [...d.equipos, unit] }));

  const addSupply = (key: string, product: Producto, quantity: number) =>
    update(key, (d) => {
      const existing = d.insumos.find((i) => i.product.id === product.id);
      return {
        ...d,
        insumos: existing
          ? d.insumos.map((i) => (i.product.id === product.id ? { ...i, quantity: i.quantity + quantity } : i))
          : [...d.insumos, { product, quantity }],
      };
    });

  const remove = (key: string) => (pieza: MaquetaPieza, kind: 'equipo' | 'insumo') =>
    update(key, (d) =>
      kind === 'equipo'
        ? { ...d, equipos: d.equipos.filter((u) => String(u.id) !== pieza.key) }
        : { ...d, insumos: d.insumos.filter((i) => String(i.product.id) !== pieza.key) },
    );

  const addDraft = () => {
    const draft = newMaquetaDraft();
    onChange([...drafts, draft]);
    setActiveKey(draft.key);
  };

  return (
    <div className="flex flex-col gap-3">
      {drafts.map((draft, index) => {
        const active = activeKey === draft.key;
        return (
          <section
            key={draft.key}
            aria-label={`Maqueta ${index + 1}`}
            className="flex flex-col gap-2 rounded-md border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium">Maqueta {index + 1}</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {count(draft.equipos.length, 'equipo', 'equipos')} · {count(draft.insumos.length, 'insumo', 'insumos')}
              </span>
              <div className="ml-auto flex gap-1">
                {!active && (
                  <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => setActiveKey(draft.key)}>
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    Agregar piezas
                  </Button>
                )}
                {drafts.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled}
                    aria-label={`Quitar la maqueta ${index + 1}`}
                    title="Quitar esta maqueta"
                    onClick={() => onChange(drafts.filter((d) => d.key !== draft.key))}
                  >
                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5 text-danger" />
                  </Button>
                )}
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className={FIELD_LABEL_CLASS}>Código de activo (opcional)</span>
              <input
                type="text"
                maxLength={30}
                className={cn(FORM_CONTROL_CLASS, 'sm:w-60')}
                value={draft.codigoActivo}
                disabled={disabled}
                aria-invalid={Boolean(assetError(draft.codigoActivo)) || undefined}
                onChange={(e) => update(draft.key, (d) => ({ ...d, codigoActivo: e.target.value }))}
              />
              {assetError(draft.codigoActivo) && (
                <span className="text-xs text-danger">{assetError(draft.codigoActivo)}</span>
              )}
            </label>

            <MaquetaPiezasList
              equipos={draft.equipos.map((u) => ({
                key: String(u.id),
                code: u.code,
                name: u.product?.name ?? '',
                detail: brandModel(u.product?.brand, u.product?.model),
              }))}
              insumos={draft.insumos.map((i) => ({
                key: String(i.product.id),
                code: i.product.codigoBarras,
                name: i.product.nombre,
                detail: brandModel(i.product.marca, i.product.modelo),
                quantity: i.quantity,
              }))}
              onRemove={remove(draft.key)}
              disabled={disabled}
            />

            {active && (
              <MaquetaPiezasPicker
                idPrefix={draft.key}
                excludeUnitIds={chosenUnitIds}
                disabled={disabled}
                onPickUnit={(u) => addUnit(draft.key, u)}
                onPickSupply={(p, q) => addSupply(draft.key, p, q)}
              />
            )}
          </section>
        );
      })}

      <Button type="button" variant="outline" size="sm" className="self-start" disabled={disabled} onClick={addDraft}>
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        Agregar otra maqueta
      </Button>
    </div>
  );
}
