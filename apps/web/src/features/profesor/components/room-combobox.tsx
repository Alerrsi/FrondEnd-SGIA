import { useId, useState } from "react";
import { useLocations } from "@sgia/api-client";

import { FORM_CONTROL_CLASS } from "@/components/ui/form-control";
import { cn } from "@/lib/cn";
import { useDebouncedValue } from "@/lib/use-debounced-value";

interface RoomComboboxProps {
  id: string;
  value: number | undefined;
  onChange: (locationId: number | undefined) => void;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Sala de la clase: se escribe el código o el nombre («A305», «computación», «piso 2») y se elige entre las salas y
 * talleres de toda la sede (`GET /api/locations?search=`), no solo los del pañol.
 */
export function RoomCombobox({ id, value, onChange, invalid, disabled, className }: RoomComboboxProps) {
  const listId = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useDebouncedValue(text.trim(), 250);

  const { data, isFetching } = useLocations({ search: search || undefined, per_page: 20 });
  const rooms = (data?.data ?? []).filter((l) => l.tipo === "sala" || l.tipo === "taller");

  const choose = (index: number) => {
    const room = rooms[index];
    if (!room) return;
    onChange(room.id);
    setText(room.nombre);
    setOpen(false);
  };

  return (
    <div className={cn("relative", className)}>
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        placeholder="Escribe la sala: A305, computación…"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && rooms[active] ? `${listId}-${rooms[active].id}` : undefined}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setActive(0);
          setOpen(true);
          if (value !== undefined) onChange(undefined);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, rooms.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && open && rooms.length > 0) {
            e.preventDefault();
            choose(active);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={cn(FORM_CONTROL_CLASS, invalid && "border-danger")}
      />
      {open && !disabled && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Salas"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-zinc-200 bg-white py-1 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          {rooms.length === 0 ? (
            <li className="px-3 py-2 text-[13px] text-zinc-500 dark:text-zinc-400">
              {isFetching ? "Buscando…" : "No hay salas con ese nombre."}
            </li>
          ) : (
            rooms.map((room, index) => (
              <li
                key={room.id}
                id={`${listId}-${room.id}`}
                role="option"
                aria-selected={room.id === value}
                // Sin esto el input pierde el foco y la lista se cierra antes del clic.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(index)}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "cursor-pointer px-3 py-2 text-[13px] text-zinc-800 dark:text-zinc-200",
                  index === active && "bg-zinc-100 dark:bg-zinc-800",
                )}
              >
                {room.nombre}
                {room.descripcion && (
                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">{room.descripcion}</span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
