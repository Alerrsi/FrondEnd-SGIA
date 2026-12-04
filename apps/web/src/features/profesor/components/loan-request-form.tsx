import { useCallback, useEffect, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import {
  useCareers,
  useCreatePrestamo,
  useStorerooms,
} from "@sgia/api-client";
import { Loader2, Send, Trash2 } from "lucide-react";

import { CareerSelect } from "@/components/shared/career-select";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAuth } from "@/features/auth/context/auth-context";
import { CatalogPanel } from "@/features/profesor/components/catalog-panel";
import { RoomCombobox } from "@/features/profesor/components/room-combobox";
import {
  initialLoanRequestValues,
  LOAN_REQUEST_SERVER_FIELDS,
  loanRequestSchema,
  toLoanRequestPayload,
  todayIso,
  type LoanRequestValues,
} from "@/features/profesor/lib/loan-request-schema";
import { apiErrorToMessage, apiFieldErrors } from "@/lib/api-error";
import { toast } from "@/lib/toast";
import { SectionTitle } from '@/components/ui/section-title';
import { FIELD_LABEL_CLASS, TABLE_HEAD_CLASS } from "@/components/ui/typography";
import { FORM_CONTROL_BASE_CLASS, FORM_CONTROL_CLASS } from "@/components/ui/form-control";

const inputClasses = FORM_CONTROL_CLASS;
const labelClasses = FIELD_LABEL_CLASS;
const errorClasses = "mt-1 text-xs text-danger";
const toId = (v: unknown) => (v === "" || v == null ? Number.NaN : Number(v));

/** Nueva solicitud remota de préstamo: datos de la actividad, pañol, sala de la clase e insumos. */
export function LoanRequestForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const create = useCreatePrestamo();
  const defaultStoreroom =
    user?.storeroom_id != null ? Number(user.storeroom_id) : null;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    trigger,
    setError,
    watch,
    formState: { errors },
  } = useForm<LoanRequestValues>({
    resolver: zodResolver(loanRequestSchema),
    defaultValues: initialLoanRequestValues(defaultStoreroom),
  });
  const items = useFieldArray({ control, name: "items" });

  const careerId = watch("career_id");
  const storeroomId = watch("storeroom_id");
  const storerooms = useStorerooms({ per_page: 100 }).data?.data ?? [];
  const hasStoreroom = Number.isFinite(storeroomId);
  // Pañol sugerido por la carrera (el de su área); el docente puede cambiarlo, pero se le pide confirmar.
  const career = (useCareers({ per_page: 100 }).data?.data ?? []).find((c) => c.id === careerId);
  const suggestedId = career?.storeroom_id ?? null;
  const suggestedName = storerooms.find((s) => s.id === suggestedId)?.name;
  const offSuggestion = suggestedId !== null && hasStoreroom && storeroomId !== suggestedId;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const locationId = watch("location_id");

  const addedIds = new Set(items.fields.map((f) => f.product_id));

  // Al cambiar de pañol, las existencias de lo ya agregado se actualizan y se avisa lo que no alcanza.
  const [shortages, setShortages] = useState<string[]>([]);
  const itemsRef = useRef(watch("items"));
  itemsRef.current = watch("items");
  const syncAvailability = useCallback(
    (availability: ReadonlyMap<number, number>) => {
      const short: string[] = [];
      itemsRef.current.forEach((item, index) => {
        const available = availability.get(item.product_id);
        if (available === undefined) return;
        if (available !== item.available)
          setValue(`items.${index}.available`, available);
        if (Number.isFinite(item.quantity) && item.quantity > available) {
          short.push(`${item.name} (${available} disp.)`);
          void trigger(`items.${index}.quantity`);
        }
      });
      setShortages((prev) =>
        prev.length === short.length && prev.every((v, i) => v === short[i]) ? prev : short,
      );
    },
    [setValue, trigger],
  );
  useEffect(() => setShortages((prev) => (prev.length ? [] : prev)), [storeroomId]);

  const send = async (values: LoanRequestValues) => {
    try {
      const loan = await create.mutateAsync(toLoanRequestPayload(values));
      toast.success(
        `Solicitud ${loan.codigo ?? loan.code ?? ""} enviada al pañol. Lo preparará antes de la actividad.`,
      );
      navigate("/profesor/solicitudes");
    } catch (error) {
      // 422: cada mensaje junto a su campo (`items.{i}.quantity` trae el stock del pañol).
      const fieldErrors = apiFieldErrors(error);
      for (const field of LOAN_REQUEST_SERVER_FIELDS) {
        if (fieldErrors[field])
          setError(field, { message: fieldErrors[field] });
      }
      for (const [key, message] of Object.entries(fieldErrors)) {
        const match = /^items\.(\d+)\.(quantity|product_id)$/.exec(key);
        if (match) setError(`items.${Number(match[1])}.quantity`, { message });
        else if (key === "items") setError("items", { message });
      }
      toast.error(apiErrorToMessage(error));
    }
  };
  const [pendingValues, setPendingValues] = useState<LoanRequestValues | null>(null);
  const onSubmit = handleSubmit((values) => {
    if (!offSuggestion) return send(values);
    setPendingValues(values);
    setConfirmOpen(true);
  });

  const pending = create.isPending;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <CatalogPanel
        addedIds={addedIds}
        storeroomId={hasStoreroom ? storeroomId : undefined}
        onAvailability={syncAvailability}
        onAdd={(item) => items.append({ ...item, quantity: 1 })}
      />

      <form
        onSubmit={onSubmit}
        noValidate
        className="flex min-w-0 flex-col gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4"
      >
        <SectionTitle>Datos de la actividad</SectionTitle>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lr-teacher" className={labelClasses}>
              Profesor
            </label>
            <input
              id="lr-teacher"
              readOnly
              value={user?.nombre ?? user?.name ?? ""}
              className={`${inputClasses} mt-1.5 bg-zinc-50 dark:bg-zinc-950`}
            />
          </div>
          <div>
            <label htmlFor="lr-career" className={labelClasses}>
              Carrera
            </label>
            <CareerSelect
              id="lr-career"
              value={Number.isFinite(careerId) ? careerId : undefined}
              onChange={(id, selected) => {
                setValue("career_id", id ?? Number.NaN, {
                  shouldValidate: true,
                });
                if (selected?.storeroom_id != null)
                  setValue("storeroom_id", selected.storeroom_id, { shouldValidate: true });
              }}
              invalid={Boolean(errors.career_id)}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.career_id && (
              <p className={errorClasses}>{errors.career_id.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="lr-subject" className={labelClasses}>
            Asignatura
          </label>
          <input
            id="lr-subject"
            {...register("subject")}
            aria-invalid={Boolean(errors.subject) || undefined}
            disabled={pending}
            className={`${inputClasses} mt-1.5`}
          />
          {errors.subject && (
            <p className={errorClasses}>{errors.subject.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lr-date" className={labelClasses}>
              Fecha de actividad
            </label>
            <input
              id="lr-date"
              type="date"
              min={todayIso()}
              {...register("loan_date")}
              aria-invalid={Boolean(errors.loan_date) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.loan_date && (
              <p className={errorClasses}>{errors.loan_date.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="lr-due" className={labelClasses}>
              Devolución (opcional)
            </label>
            <input
              id="lr-due"
              type="date"
              min={watch("loan_date") || todayIso()}
              {...register("due_date")}
              aria-invalid={Boolean(errors.due_date) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.due_date ? (
              <p className={errorClasses}>{errors.due_date.message}</p>
            ) : (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Si lo dejas vacío, el mismo día.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lr-start" className={labelClasses}>
              Hora inicio
            </label>
            <input
              id="lr-start"
              type="time"
              {...register("start_time")}
              aria-invalid={Boolean(errors.start_time) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.start_time && (
              <p className={errorClasses}>{errors.start_time.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="lr-end" className={labelClasses}>
              Hora término
            </label>
            <input
              id="lr-end"
              type="time"
              {...register("end_time")}
              aria-invalid={Boolean(errors.end_time) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.end_time && (
              <p className={errorClasses}>{errors.end_time.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="lr-storeroom" className={labelClasses}>
              Pañol a solicitar
            </label>
            <select
              id="lr-storeroom"
              value={hasStoreroom ? storeroomId : ""}
              onChange={(e) =>
                setValue("storeroom_id", toId(e.target.value), {
                  shouldValidate: true,
                })
              }
              aria-invalid={Boolean(errors.storeroom_id) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="">Selecciona…</option>
              {storerooms.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.storeroom_id ? (
              <p className={errorClasses}>{errors.storeroom_id.message}</p>
            ) : offSuggestion ? (
              <p className="mt-1 text-xs text-warn">
                {career?.name} se atiende en el {suggestedName ?? "pañol de su área"}.
              </p>
            ) : (
              suggestedId !== null && (
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Sugerido para tu carrera.
                </p>
              )
            )}
          </div>
          <div>
            <label htmlFor="lr-location" className={labelClasses}>
              Sala de la clase
            </label>
            <RoomCombobox
              id="lr-location"
              value={Number.isFinite(locationId) ? locationId : undefined}
              onChange={(id) =>
                setValue("location_id", id ?? Number.NaN, { shouldValidate: id !== undefined })
              }
              invalid={Boolean(errors.location_id)}
              disabled={pending}
              className="mt-1.5"
            />
            {errors.location_id && (
              <p className={errorClasses}>{errors.location_id.message}</p>
            )}
          </div>
        </div>

        <fieldset className="flex min-w-0 flex-col gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
          <legend className={`${labelClasses} px-1`}>Lista de insumos</legend>
          {items.fields.length === 0 ? (
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
              Agrega productos desde el catálogo.
            </p>
          ) : (
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className={TABLE_HEAD_CLASS}>
                <tr>
                  <th className="px-2 py-1.5 font-medium">Producto</th>
                  <th className="w-24 px-2 py-1.5 font-medium">Cantidad</th>
                  <th className="w-8"><span className="sr-only">Quitar</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {items.fields.map((field, index) => {
                  const rowError = errors.items?.[index]?.quantity;
                  return (
                    <tr key={field.id} className="align-top">
                      <td className="px-2 py-1.5 text-zinc-800 dark:text-zinc-200">
                        {field.name}
                        <span className="ml-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          ({field.available} disp.)
                        </span>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min={1}
                          max={field.available}
                          aria-label={`Cantidad de ${field.name}`}
                          {...register(`items.${index}.quantity`, {
                            valueAsNumber: true,
                          })}
                          aria-invalid={Boolean(rowError) || undefined}
                          disabled={pending}
                          className={inputClasses}
                        />
                        {rowError && (
                          <p className={errorClasses}>{rowError.message}</p>
                        )}
                      </td>
                      <td className="py-1.5 pl-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Quitar ${field.name}`}
                          disabled={pending}
                          onClick={() => items.remove(index)}
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {shortages.length > 0 && (
            <p
              role="alert"
              className="text-xs text-warn"
            >
              Con este pañol ya no alcanzan: {shortages.join(", ")}. Ajusta las
              cantidades.
            </p>
          )}
          {errors.items?.message && (
            <p className={errorClasses}>{errors.items.message}</p>
          )}
          {errors.items?.root?.message && (
            <p className={errorClasses}>{errors.items.root.message}</p>
          )}
        </fieldset>

        <div>
          <label htmlFor="lr-notes" className={labelClasses}>
            Notas (opcional)
          </label>
          <textarea
            id="lr-notes"
            {...register("notes")}
            disabled={pending}
            rows={2}
            className={`${FORM_CONTROL_BASE_CLASS} mt-1.5 py-1.5`}
          />
          {errors.notes && (
            <p className={errorClasses}>{errors.notes.message}</p>
          )}
        </div>

        <div className="flex justify-end border-t border-zinc-200 dark:border-zinc-800 pt-3">
          <Button type="submit" disabled={pending}>
            {pending ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <Send aria-hidden="true" className="h-4 w-4" />
            )}
            Enviar solicitud
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="¿Enviar a otro pañol?"
        description={`${career?.name ?? "Tu carrera"} se atiende en el ${suggestedName ?? "pañol de su área"}. ¿Seguro que quieres solicitar al ${storerooms.find((s) => s.id === storeroomId)?.name ?? "pañol elegido"}?`}
        confirmLabel="Enviar igual"
        cancelLabel="Volver"
        loading={pending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          if (pendingValues) await send(pendingValues);
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}
