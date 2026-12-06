import { useMyLoanedUnits } from "@sgia/api-client";

import { FORM_CONTROL_CLASS } from "@/components/ui/form-control";
import { FIELD_LABEL_CLASS } from "@/components/ui/typography";

/**
 * Equipos que el docente tiene en préstamo: elegir uno llena el código del informe de novedades.
 * Si no está en la lista (un equipo de la sala que no pidió), se escribe el código a mano.
 */
export function MyLoanedUnitsSelect({
  value,
  disabled,
  onSelect,
}: {
  value: string;
  disabled?: boolean;
  onSelect: (code: string) => void;
}) {
  const { data: units = [], isLoading } = useMyLoanedUnits();

  if (!isLoading && units.length === 0) return null;
  const selected = units.some((u) => u.code === value) ? value : "";

  return (
    <div>
      <label htmlFor="inc-my-unit" className={FIELD_LABEL_CLASS}>
        Equipo que pediste
      </label>
      <select
        id="inc-my-unit"
        value={selected}
        disabled={disabled || isLoading}
        onChange={(e) => onSelect(e.target.value)}
        className={`${FORM_CONTROL_CLASS} mt-1.5`}
      >
        <option value="">{isLoading ? "Cargando tus préstamos…" : "Otro equipo (escribe el código)"}</option>
        {units.map((unit) => (
          <option key={unit.code} value={unit.code}>
            {unit.name} · {unit.code}
            {unit.loanCode ? ` (${unit.loanCode})` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
