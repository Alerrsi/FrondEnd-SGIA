import { RoomCombobox } from '@/features/profesor/components/room-combobox';
import { cn } from '@/lib/cn';

export interface SalaSelectorProps {
  value: number;
  onChange: (locationId: number) => void;
  className?: string;
}

const ALL_TYPES = ['sala', 'taller', 'panol', 'bodega'];

/** Cambia de sala sin recargar la página: se escribe el código o el nombre y se elige entre todas las de la sede. */
export function SalaSelector({ value, onChange, className }: SalaSelectorProps) {
  return (
    <div className={cn('w-full min-w-0 sm:w-64', className)}>
      <label htmlFor="mapa-sala" className="sr-only">
        Sala
      </label>
      <RoomCombobox
        id="mapa-sala"
        value={value > 0 ? value : undefined}
        onChange={(id) => id !== undefined && onChange(id)}
        types={ALL_TYPES}
      />
    </div>
  );
}
