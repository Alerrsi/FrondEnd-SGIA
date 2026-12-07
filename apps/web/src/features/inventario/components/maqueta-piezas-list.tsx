import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CODE_CHIP_CLASS, STATE_TEXT_CLASS } from '@/components/ui/typography';

export interface MaquetaPieza {
  key: string;
  /** Código de la unidad de equipo o del insumo. */
  code?: string | null;
  name: string;
  /** Marca · modelo, si los tiene. */
  detail?: string;
  /** Solo insumos. */
  quantity?: number;
}

/** Equipos e insumos de una maqueta, con «Quitar» opcional (alta de maquetas y ficha de cada unidad). */
export function MaquetaPiezasList({
  equipos,
  insumos,
  onRemove,
  disabled = false,
}: {
  equipos: MaquetaPieza[];
  insumos: MaquetaPieza[];
  onRemove?: (pieza: MaquetaPieza, kind: 'equipo' | 'insumo') => void;
  disabled?: boolean;
}) {
  if (equipos.length === 0 && insumos.length === 0) {
    return <p className={STATE_TEXT_CLASS}>Sin equipos ni insumos.</p>;
  }

  const row = (pieza: MaquetaPieza, kind: 'equipo' | 'insumo') => (
    <li key={pieza.key} className="flex items-center gap-2 py-1.5 text-[13px]">
      {pieza.code && <span className={CODE_CHIP_CLASS}>{pieza.code}</span>}
      <span className="min-w-0 flex-1 truncate">
        {pieza.name}
        {pieza.detail && <span className="text-zinc-500 dark:text-zinc-400"> · {pieza.detail}</span>}
      </span>
      {pieza.quantity !== undefined && <span className="font-mono text-xs">× {pieza.quantity}</span>}
      {onRemove && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={`Quitar ${pieza.code ?? pieza.name} de la maqueta`}
          onClick={() => onRemove(pieza, kind)}
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
          Quitar
        </Button>
      )}
    </li>
  );

  return (
    <div className="flex flex-col gap-2">
      {equipos.length > 0 && (
        <ul aria-label="Equipos de la maqueta" className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
          {equipos.map((p) => row(p, 'equipo'))}
        </ul>
      )}
      {insumos.length > 0 && (
        <ul aria-label="Insumos de la maqueta" className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
          {insumos.map((p) => row(p, 'insumo'))}
        </ul>
      )}
    </div>
  );
}
