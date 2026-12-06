import { useEffect, useMemo, useState } from "react";
import { FilePicker } from '@/components/ui/file-picker';
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useCreateIncidentReport,
  useEquipmentUnitByCode,
  useLocations,
} from "@sgia/api-client";
import { INCIDENT_LOCATION_TYPES, INCIDENT_PROBLEM_LABELS } from "@sgia/types";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogCloseButton, DialogFooter } from "@/components/ui/dialog";
import { MyLoanedUnitsSelect } from "@/features/profesor/components/my-loaned-units-select";
import { SignaturePad } from "@/features/profesor/components/signature-pad";
import {
  incidentFormSchema,
  initialIncidentValues,
  toIncidentPayload,
  todayIso,
  type IncidentFormValues,
} from "@/features/profesor/lib/incident-form-schema";
import { apiErrorToMessage } from "@/lib/api-error";
import { toast } from "@/lib/toast";
import { FIELD_LABEL_CLASS } from "@/components/ui/typography";
import { FORM_CONTROL_CLASS } from "@/components/ui/form-control";

const inputClasses =
  FORM_CONTROL_CLASS;
const labelClasses = FIELD_LABEL_CLASS;
const errorClasses = "mt-1 text-xs text-danger";

/**
 * Datos que llegan ya puestos (devolución del pañol). Con `reported_for` se muestra «A nombre de»:
 * el pañol informa por quien pidió, p. ej. un alumno, que no tiene cuenta.
 */
export type IncidentPrefill = Partial<
  Pick<IncidentFormValues, "equipment_code" | "subject" | "location_id" | "reported_for">
>;

interface NewIncidentDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (code: string | null | undefined) => void;
  subjectLabel?: string;
  prefill?: IncidentPrefill;
  /** Docente: lista sus equipos prestados para elegir el del informe. */
  showMyLoans?: boolean;
}

/** Informe de novedades de docentes y pañoleros (réplica del formulario en papel). */
export function NewIncidentDialog({
  open,
  onClose,
  onCreated,
  subjectLabel = "Asignatura",
  prefill,
  showMyLoans = false,
}: NewIncidentDialogProps) {
  const create = useCreateIncidentReport();
  const startValues = useMemo(
    () => ({
      ...initialIncidentValues(),
      ...Object.fromEntries(Object.entries(prefill ?? {}).filter(([, v]) => v !== undefined)),
    }),
    [prefill],
  );
  const onBehalf = prefill?.reported_for !== undefined;
  const locations = (useLocations({ per_page: 100 }).data?.data ?? []).filter((l) =>
    INCIDENT_LOCATION_TYPES.includes(l.tipo),
  );
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<IncidentFormValues>({
    resolver: zodResolver(incidentFormSchema),
    // Con lo precargado desde el inicio: el `<select>` de sala no toma un valor puesto después por `reset`.
    defaultValues: startValues,
  });

  useEffect(() => {
    if (open) {
      reset(startValues);
      setLookupCode(prefill?.equipment_code || undefined);
    }
  }, [open, reset, startValues, prefill]);

  const problems = watch("problems");
  const locationId = watch("location_id");
  // Vista previa del equipo al salir del campo; si es un insumo (404) se envía igual.
  const [lookupCode, setLookupCode] = useState<string | undefined>();
  const unit = useEquipmentUnitByCode(lookupCode);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const report = await create.mutateAsync(toIncidentPayload(values));
      toast.success("Informe enviado.");
      onCreated(report.code);
      onClose();
    } catch (error) {
      toast.error(apiErrorToMessage(error));
    }
  });

  const pending = create.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Nuevo informe de novedades"
      description="Reporta fallas, faltantes o problemas ocurridos en un laboratorio."
      size="lg"
      hasUnsavedChanges={() => isDirty}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="inc-subject" className={labelClasses}>
              {subjectLabel}
            </label>
            <input
              id="inc-subject"
              {...register("subject")}
              aria-invalid={Boolean(errors.subject) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.subject && (
              <p className={errorClasses}>{errors.subject.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="inc-date" className={labelClasses}>
              Fecha
            </label>
            <input
              id="inc-date"
              type="date"
              max={todayIso()}
              {...register("report_date")}
              aria-invalid={Boolean(errors.report_date) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.report_date && (
              <p className={errorClasses}>{errors.report_date.message}</p>
            )}
          </div>
        </div>

        {onBehalf && (
          <div>
            <label htmlFor="inc-reported-for" className={labelClasses}>
              A nombre de (alumno o docente que pidió el equipo)
            </label>
            <input
              id="inc-reported-for"
              {...register("reported_for")}
              aria-invalid={Boolean(errors.reported_for) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            />
            {errors.reported_for ? (
              <p className={errorClasses}>{errors.reported_for.message}</p>
            ) : (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Quien pidió firma abajo; queda registrado que lo ingresaste tú.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="inc-location" className={labelClasses}>
              Laboratorio o pañol
            </label>
            <select
              id="inc-location"
              // Controlado: las salas llegan después de abrir y la precargada debe quedar elegida.
              value={Number.isFinite(locationId) ? String(locationId) : ""}
              {...register("location_id", {
                setValueAs: (v) =>
                  v === "" || v == null ? Number.NaN : Number(v),
              })}
              aria-invalid={Boolean(errors.location_id) || undefined}
              disabled={pending}
              className={`${inputClasses} mt-1.5`}
            >
              <option value="">Selecciona…</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre}
                </option>
              ))}
            </select>
            {errors.location_id && (
              <p className={errorClasses}>{errors.location_id.message}</p>
            )}
          </div>
          <div>
            {showMyLoans && (
              <div className="mb-3">
                <MyLoanedUnitsSelect
                  value={watch("equipment_code") ?? ""}
                  disabled={pending}
                  onSelect={(code) => {
                    setValue("equipment_code", code, { shouldDirty: true });
                    setLookupCode(code || undefined);
                  }}
                />
              </div>
            )}
            <label htmlFor="inc-code" className={labelClasses}>
              Código del equipo (opcional)
            </label>
            <input
              id="inc-code"
              {...register("equipment_code", {
                onBlur: (e) =>
                  setLookupCode(e.target.value.trim() || undefined),
              })}
              disabled={pending}
              placeholder="PRO-ISD-000001"
              className={`${inputClasses} mt-1.5`}
            />
            {lookupCode && unit.data && (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {unit.data.product?.name ?? "Equipo"} ·{" "}
                <span className="font-code">{unit.data.code}</span>
              </p>
            )}
            {lookupCode && unit.isError && (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Sin vista previa (puede ser un insumo); se enviará igual.
              </p>
            )}
          </div>
        </div>

        <fieldset className="flex flex-col gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 p-3">
          <legend className={`${labelClasses} px-1`}>Problemas</legend>
          {problems.map((problem, index) => {
            const rowError = errors.problems?.[index]?.description;
            return (
              <div key={problem.type} className="flex flex-col gap-1">
                <label className="flex items-center gap-2 text-xs text-zinc-800 dark:text-zinc-200">
                  <input
                    type="checkbox"
                    {...register(`problems.${index}.checked`)}
                    disabled={pending}
                  />
                  {INCIDENT_PROBLEM_LABELS[problem.type]}
                </label>
                {problem.checked && (
                  <>
                    <textarea
                      {...register(`problems.${index}.description`)}
                      aria-label={`Descripción: ${INCIDENT_PROBLEM_LABELS[problem.type]}`}
                      aria-invalid={Boolean(rowError) || undefined}
                      disabled={pending}
                      rows={2}
                      className={`${inputClasses} h-auto py-1.5 font-sans`}
                    />
                    {rowError && (
                      <p className={errorClasses}>{rowError.message}</p>
                    )}
                  </>
                )}
              </div>
            );
          })}
          {typeof errors.problems?.message === "string" && (
            <p className={errorClasses}>{errors.problems.message}</p>
          )}
          {errors.problems?.root?.message && (
            <p className={errorClasses}>{errors.problems.root.message}</p>
          )}
        </fieldset>

        <div>
          <label htmlFor="inc-suggestion" className={labelClasses}>
            Sugerencia (opcional)
          </label>
          <textarea
            id="inc-suggestion"
            {...register("suggestion")}
            disabled={pending}
            rows={2}
            className={`${inputClasses} mt-1.5 h-auto py-1.5 font-sans`}
          />
        </div>

        <div>
          <label htmlFor="inc-photo" className={labelClasses}>
            Foto de evidencia (opcional)
          </label>
          <div className="mt-1.5">
            <FilePicker
              id="inc-photo"
              kind="photo"
              label="Foto de evidencia"
              hint="jpg, png o webp · máx. 10 MB"
              accept="image/jpeg,image/png,image/webp"
              disabled={pending}
              invalid={Boolean(errors.evidence_photo)}
              file={watch('evidence_photo') ?? null}
              onFiles={(files) => setValue('evidence_photo', files[0] ?? null, { shouldValidate: true })}
              onClear={() => setValue('evidence_photo', null, { shouldValidate: true })}
            />
          </div>
          {errors.evidence_photo && (
            <p className={errorClasses}>{errors.evidence_photo.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="inc-attachment" className={labelClasses}>
            Documento de respaldo (opcional)
          </label>
          <div className="mt-1.5">
            <FilePicker
              id="inc-attachment"
              kind="file"
              label="Documento de respaldo"
              hint="PDF, Word o imagen · máx. 10 MB"
              accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp"
              disabled={pending}
              invalid={Boolean(errors.attachment)}
              file={watch('attachment') ?? null}
              onFiles={(files) => setValue('attachment', files[0] ?? null, { shouldValidate: true })}
              onClear={() => setValue('attachment', null, { shouldValidate: true })}
            />
          </div>
          {errors.attachment && <p className={errorClasses}>{errors.attachment.message}</p>}
        </div>

        <div>
          <span className={labelClasses}>Firma</span>
          <div className="mt-1.5">
            <Controller
              name="signature"
              control={control}
              render={({ field }) => (
                <SignaturePad
                  onChange={(dataUrl) => field.onChange(dataUrl)}
                  invalid={Boolean(errors.signature)}
                />
              )}
            />
          </div>
          {errors.signature && (
            <p className={errorClasses}>{errors.signature.message}</p>
          )}
        </div>

        <DialogFooter>
          <DialogCloseButton disabled={pending}>Cancelar</DialogCloseButton>
          <Button type="submit" size="sm" disabled={pending}>
            {pending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Enviar informe
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
