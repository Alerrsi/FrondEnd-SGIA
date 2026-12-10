import type {
  DeliverLoanPayload,
  AprobarPrestamoPayload,
  CreatePrestamoPayload,
  LoanCheckinPayload,
  LoanCheckoutPayload,
  LoanExportParams,
  LoanRequestQueryParams,
  LoanReview,
  PendingLoanParams,
  PaginatedResponse,
  Prestamo,
  PrestamoParams,
  RechazarPrestamoPayload,
  RemoteLoanRequestPayload,
} from '@sgia/types';
import { del, get, getBlob, post } from '../http';

export function normalizePrestamo(raw: any): Prestamo {
  if (!raw) return raw;
  const items = (raw.items ?? []).map((it: any) => ({
    id: it.id,
    prestamoId: it.prestamoId ?? it.loan_id,
    productoId: it.productoId ?? it.product_id ?? it.product?.id ?? 0,
    product_id: it.product_id ?? it.productoId ?? it.product?.id ?? 0,
    cantidad: it.cantidad ?? it.quantity ?? 1,
    quantity: it.quantity ?? it.cantidad ?? 1,
    nombre: it.nombre ?? it.product?.nombre ?? it.name ?? it.product?.name ?? 'Producto',
    codigoBarras:
      it.codigoBarras ?? it.barcode ?? it.product?.codigoBarras ?? it.product?.barcode ?? '',
    stockActual: it.stockActual ?? it.current_stock ?? it.available_stock ?? it.product?.stock ?? 0,
    sala: it.sala ?? it.location?.sala ?? it.location?.nombre ?? it.product?.ubicacion?.sala ?? '',
    // La API entrega `cajon` como objeto `{ id, codigo, descripcion }`.
    cajon:
      (typeof it.cajon === 'string' ? it.cajon : it.cajon?.codigo) ??
      it.location?.cajon ??
      it.product?.ubicacion?.cajon ??
      '',
    delivered_quantity: it.delivered_quantity,
    returned_quantity: it.returned_quantity,
    consumed_quantity: it.consumed_quantity,
    units: it.units,
    cajon_id: (typeof it.cajon === 'object' ? it.cajon?.id : undefined) ?? it.product?.cajon_id ?? null,
    cajon_barcode: (typeof it.cajon === 'object' ? it.cajon?.barcode : undefined) ?? null,
  }));

  const eventos = (raw.eventos ?? raw.history ?? raw.events ?? []).map((ev: any, idx: number) => ({
    id: ev.id ?? idx + 1,
    titulo: ev.titulo ?? ev.title ?? 'Registro de Préstamo',
    fecha: ev.fecha ?? ev.date ?? ev.created_at ?? '',
    usuario: ev.usuario ?? ev.user?.nombre ?? ev.user?.name ?? null,
    rol: ev.rol ?? ev.user?.rol ?? null,
    descripcion: ev.descripcion ?? ev.description ?? ev.notes ?? null,
    tipo: ev.tipo ?? ev.type ?? 'solicitud',
  }));

  let diasAtraso = raw.diasAtraso ?? raw.days_overdue;
  if (diasAtraso === undefined && (raw.is_overdue === true || raw.estado === 'atrasado' || raw.status === 'atrasado')) {
    diasAtraso = 1;
  }

  const status = raw.status ?? raw.estado ?? 'pendiente';

  return {
    id: raw.id,
    codigo: raw.codigo ?? raw.code ?? `PRS-${String(raw.id).padStart(5, '0')}`,
    code: raw.codigo ?? raw.code ?? `PRS-${String(raw.id).padStart(5, '0')}`,
    solicitanteId: raw.solicitanteId ?? raw.user_id ?? 0,
    solicitanteNombre:
      raw.solicitanteNombre ??
      raw.user?.name ??
      raw.user?.nombre ??
      raw.borrower_name ??
      raw.student?.full_name ??
      'Docente',
    solicitanteRun:
      raw.solicitanteRun ??
      raw.user?.run ??
      raw.user?.rut ??
      raw.docente_run ??
      raw.borrower_document ??
      raw.student?.rut ??
      '',
    user_id: raw.user_id ?? raw.solicitanteId,
    student_id: raw.student_id ?? raw.student?.id ?? null,
    student: raw.student ?? null,
    items,
    origen: raw.origen ?? raw.tipo ?? raw.type ?? 'remoto',
    estado: status,
    status,
    status_label: raw.status_label,
    asignatura: raw.asignatura ?? raw.subject ?? null,
    subject: raw.subject ?? raw.asignatura ?? null,
    carrera:
      raw.carrera ?? (typeof raw.career === 'string' ? raw.career : raw.career?.name) ?? null,
    career_id: raw.career_id ?? raw.career?.id ?? null,
    career: raw.career && typeof raw.career === 'object' ? raw.career : null,
    sala: raw.sala ?? raw.room ?? null,
    room: raw.room ?? raw.sala ?? null,
    fechaSolicitada: raw.fechaSolicitada ?? raw.loan_date ?? raw.fecha ?? null,
    loan_date: raw.loan_date ?? raw.fechaSolicitada ?? raw.fecha ?? null,
    due_date: raw.due_date ?? null,
    time_block: raw.time_block ?? null,
    start_time: raw.start_time ? String(raw.start_time).slice(0, 5) : null,
    end_time: raw.end_time ? String(raw.end_time).slice(0, 5) : null,
    storeroom_id: raw.storeroom_id ?? raw.storeroom?.id ?? null,
    storeroom: raw.storeroom ?? null,
    location_id: raw.location_id ?? raw.location?.id ?? null,
    location: raw.location ?? null,
    teacher: raw.teacher ?? null,
    fechaDevolucion: raw.fechaDevolucion ?? raw.return_date ?? null,
    return_date: raw.return_date ?? raw.fechaDevolucion ?? null,
    // Devolución registrada: sin ella un préstamo `procesado` sigue «En préstamo» (`loanDisplayState`).
    returned_at: raw.returned_at ?? null,
    fechaEntrega: raw.fechaEntrega ?? raw.delivery_date ?? null,
    motivoRechazo: raw.motivoRechazo ?? raw.rejection_reason ?? null,
    rejection_reason: raw.rejection_reason ?? raw.motivoRechazo ?? null,
    observaciones: raw.observaciones ?? raw.notes ?? null,
    notes: raw.notes ?? raw.observaciones ?? null,
    procesadoPorId: raw.procesadoPorId ?? raw.processed_by_id ?? null,
    procesadoPorNombre:
      raw.procesadoPorNombre ?? raw.processed_by?.name ?? raw.processor?.nombre ?? null,
    tramitadoAt: raw.tramitadoAt ?? raw.processed_at ?? null,
    processed_at: raw.processed_at ?? raw.tramitadoAt ?? null,
    diasAtraso,
    allowed_transitions: raw.allowed_transitions,
    eventos,
    createdAt: raw.createdAt ?? raw.created_at ?? '',
    created_at: raw.created_at ?? raw.createdAt ?? '',
    updatedAt: raw.updatedAt ?? raw.updated_at ?? '',
    updated_at: raw.updated_at ?? raw.updatedAt ?? '',
  };
}

/** Las operaciones responden `{ message, loan }`, `{ message, data }` o ambas claves. */
function loanFromResponse(response: any): Prestamo {
  return normalizePrestamo(response?.loan ?? response?.data ?? response);
}

function normalizePaginatedLoans(res: any): PaginatedResponse<Prestamo> {
  const rawList = Array.isArray(res) ? res : (res?.data ?? []);
  const data = rawList.map(normalizePrestamo);
  const meta = res?.meta ?? {
    currentPage: res?.current_page ?? res?.currentPage ?? 1,
    lastPage: res?.last_page ?? res?.lastPage ?? 1,
    perPage: res?.per_page ?? res?.perPage ?? data.length,
    total: res?.total ?? data.length,
  };
  return { data, meta };
}

// El backend solo tiene los estados pendiente, en_proceso, procesado y rechazado;
// «activo», «devuelto» y «atrasado» son filtros aparte (devuelto / atrasado).
export function setLoanStatusQuery(query: URLSearchParams, status?: string): void {
  switch (status) {
    case undefined:
    case '':
    case 'todos':
      return;
    case 'activo':
      query.set('status', 'procesado');
      query.set('devuelto', '0');
      return;
    case 'devuelto':
      query.set('devuelto', '1');
      return;
    case 'atrasado':
      query.set('atrasado', '1');
      return;
    case 'preparado':
      query.set('status', 'en_proceso');
      return;
    case 'procesada':
    case 'entregado':
      query.set('status', 'procesado');
      return;
    case 'rechazada':
      query.set('status', 'rechazado');
      return;
    default:
      query.set('status', status);
  }
}

export async function fetchLoans(params?: PrestamoParams): Promise<PaginatedResponse<Prestamo>> {
  const query = new URLSearchParams();
  setLoanStatusQuery(query, params?.status ?? params?.estado);
  if (params?.devuelto !== undefined) query.set('devuelto', params.devuelto ? '1' : '0');
  if (params?.atrasado) query.set('atrasado', '1');

  const tipo = params?.tipo ?? params?.type ?? params?.origen;
  if (tipo) query.set('tipo', tipo);

  const insumo = params?.insumo ?? params?.product;
  if (insumo) query.set('insumo', insumo);

  const profesor = params?.profesor ?? params?.teacher ?? params?.borrower ?? params?.docente;
  if (profesor) query.set('profesor', profesor);

  if (params?.run) query.set('run', params.run);

  const asignatura = params?.asignatura ?? params?.subject;
  if (asignatura) query.set('asignatura', asignatura);

  const sala = params?.sala ?? params?.room;
  if (sala) query.set('sala', sala);

  if (params?.career_id) query.set('career_id', String(params.career_id));
  if (params?.storeroom_id) query.set('storeroom_id', String(params.storeroom_id));
  if (params?.location_id) query.set('location_id', String(params.location_id));
  if (params?.loan_date) query.set('loan_date', params.loan_date);

  if (params?.search) query.set('search', params.search);

  const startDate = params?.start_date ?? params?.fecha_desde;
  const endDate = params?.end_date ?? params?.fecha_hasta;
  if (startDate) query.set('start_date', startDate);
  if (endDate) query.set('end_date', endDate);

  if (params?.page) query.set('page', String(params.page));

  const perPage = params?.per_page ?? params?.perPage;
  if (perPage) query.set('per_page', String(perPage));

  const qs = query.toString();
  const response = await get<any>(`/loans${qs ? `?${qs}` : ''}`);
  return normalizePaginatedLoans(response);
}

export async function fetchLoan(id: number): Promise<Prestamo> {
  const response = await get<any>(`/loans/${id}`);
  return normalizePrestamo(response?.data ?? response);
}

export async function fetchPendingLoans(
  params?: PendingLoanParams,
): Promise<PaginatedResponse<Prestamo>> {
  const query = new URLSearchParams();
  if (params?.storeroom_id) query.set('storeroom_id', String(params.storeroom_id));
  if (params?.per_page) query.set('per_page', String(params.per_page));
  if (params?.page) query.set('page', String(params.page));
  const qs = query.toString();
  const response = await get<any>(`/loans/pending${qs ? `?${qs}` : ''}`);
  return normalizePaginatedLoans(response);
}

/** Propuesta de unidades y disponibilidad para revisar una solicitud pendiente. */
export async function fetchLoanReview(id: number): Promise<LoanReview> {
  const response = await get<{ data: LoanReview }>(`/loans/${id}/review`);
  return response.data;
}

/**
 * Cliente nuevo (con `location_id`/`storeroom_id`/horas): el backend deriva `room` y `time_block`.
 * Cliente antiguo (móvil): texto libre `room` y `time_block`.
 */
function scheduleFields(payload: RemoteLoanRequestPayload | CreatePrestamoPayload) {
  const p = payload as CreatePrestamoPayload;
  if (p.location_id !== undefined || p.start_time !== undefined || p.storeroom_id !== undefined) {
    return {
      storeroom_id: p.storeroom_id,
      location_id: p.location_id,
      start_time: p.start_time,
      end_time: p.end_time,
    };
  }
  return {
    room: p.room ?? p.sala ?? '',
    time_block: p.time_block ?? '',
  };
}

export async function createLoanRequest(
  payload: RemoteLoanRequestPayload | CreatePrestamoPayload,
): Promise<Prestamo> {
  const body = {
    items: payload.items.map((it: any) => ({
      product_id: it.product_id ?? it.productoId,
      quantity: it.quantity ?? it.cantidad ?? 1,
    })),
    subject: (payload as any).subject ?? (payload as any).asignatura ?? '',
    career_id: payload.career_id,
    loan_date:
      (payload as any).loan_date ??
      (payload as any).fechaSolicitada ??
      (payload as any).fecha ??
      '',
    ...(payload.due_date ? { due_date: payload.due_date } : {}),
    notes: (payload as any).notes,
    ...scheduleFields(payload),
  };
  const response = await post<any, any>('/loans/requests', body);
  return normalizePrestamo(response?.data ?? response);
}

export const createPrestamo = createLoanRequest;

export async function fetchMyLoanRequests(params?: LoanRequestQueryParams): Promise<Prestamo[]> {
  const query = new URLSearchParams();
  const status = params?.status ?? params?.estado;
  if (status) query.set('status', status);
  if (params?.storeroom_id) query.set('storeroom_id', String(params.storeroom_id));
  if (params?.career_id) query.set('career_id', String(params.career_id));
  if (params?.loan_date) query.set('loan_date', params.loan_date);
  if (params?.per_page) query.set('per_page', String(params.per_page));
  if (params?.page) query.set('page', String(params.page));
  const qs = query.toString();
  const response = await get<any>(`/loans/requests${qs ? `?${qs}` : ''}`);
  const list = Array.isArray(response) ? response : (response?.data ?? []);
  return list.map(normalizePrestamo);
}

export async function cancelLoanRequest(id: number): Promise<void> {
  return del<void>(`/loans/requests/${id}`);
}

export async function approveLoan(id: number, payload?: AprobarPrestamoPayload): Promise<Prestamo> {
  const body = {
    return_date: payload?.return_date ?? payload?.fechaDevolucion,
    notes: payload?.notes,
    ...(payload?.items && payload.items.length > 0 ? { items: payload.items } : {}),
  };
  const response = await post<any, any>(`/loans/${id}/approve`, body);
  return loanFromResponse(response);
}

export const approbarPrestamo = approveLoan;

export async function rejectLoan(id: number, payload: RechazarPrestamoPayload): Promise<Prestamo> {
  const reason = payload.rejection_reason ?? payload.motivoRechazo ?? payload.motivo ?? '';
  const body = {
    rejection_reason: reason,
    motivo: reason,
  };
  const response = await post<any, any>(`/loans/${id}/reject`, body);
  return loanFromResponse(response);
}

export const rechazarPrestamo = rejectLoan;

/**
 * Préstamo presencial directo (§10). El solicitante puede ser:
 * - un estudiante existente (`student_id`): el backend toma de él nombre y documento;
 * - un RUT sin registrar (`student_rut` + `borrower_name` opcional): el backend crea al estudiante;
 * - un docente u otra persona (`borrower_name` + `borrower_document`).
 * `student_id` y `student_rut` son excluyentes: si llegan ambos prevalece `student_id`.
 */
export async function checkoutLoan(payload: LoanCheckoutPayload): Promise<Prestamo> {
  const subject = payload.subject ?? payload.asignatura ?? '';
  const room = payload.room ?? payload.sala ?? '';
  const loanDate = payload.loan_date ?? payload.fecha ?? new Date().toISOString().split('T')[0];

  const borrower: Record<string, unknown> = {};
  if (payload.student_id !== undefined) {
    borrower.student_id = payload.student_id;
  } else if (payload.student_rut) {
    borrower.student_rut = payload.student_rut;
    const name = payload.borrower_name ?? payload.solicitante;
    if (name) borrower.borrower_name = name;
  } else {
    borrower.borrower_name =
      payload.borrower_name ?? payload.solicitante ?? payload.docente_run ?? '';
    borrower.borrower_document =
      payload.borrower_document ??
      payload.credencial ??
      payload.credential_code ??
      payload.docente_run ??
      null;
  }

  const body = {
    ...borrower,
    items: payload.items.map((it) => ({
      product_id: it.product_id,
      quantity: it.quantity,
      barcode: it.barcode,
      ...(it.unit_ids && it.unit_ids.length > 0 ? { unit_ids: it.unit_ids } : {}),
    })),
    subject,
    career_id: payload.career_id,
    room,
    loan_date: loanDate,
    due_date: payload.due_date ?? null,
    time_block: payload.time_block ?? null,
    notes: payload.notes ?? null,
    ...(payload.storeroom_id ? { storeroom_id: payload.storeroom_id } : {}),
  };
  const response = await post<typeof body, any>('/loans/checkout', body);
  return loanFromResponse(response);
}

export async function deliverLoan(id: number, payload?: DeliverLoanPayload): Promise<Prestamo> {
  const response = await post<DeliverLoanPayload, any>(`/loans/${id}/deliver`, payload);
  return loanFromResponse(response);
}

export async function checkinLoan(payload: LoanCheckinPayload): Promise<Prestamo> {
  const response = await post<LoanCheckinPayload, any>('/loans/checkin', payload);
  return loanFromResponse(response);
}

/**
 * Historial de préstamos como archivo (docs/exportaciones-y-campana.md): `pdf`, `excel` (`.xlsx` real) o CSV.
 * Se lee como Blob (`getBlob`); las fechas viajan como `from`/`to`, que es lo que filtra el export.
 */
/**
 * Filtros del export de préstamos con los nombres del backend: fechas como `from`/`to` y el estado
 * de la pantalla traducido igual que en `fetchLoans` (activo → `status=procesado&devuelto=0`, etc.).
 */
export function loanExportFilters(params?: Omit<LoanExportParams, 'format'>): Record<string, string> {
  const query = new URLSearchParams();
  const startDate = params?.start_date ?? params?.from_date;
  const endDate = params?.end_date ?? params?.to_date;
  if (startDate) query.set('from', startDate);
  if (endDate) query.set('to', endDate);
  setLoanStatusQuery(query, params?.status);
  if (params?.search) query.set('search', params.search);
  if (params?.career_id) query.set('career_id', String(params.career_id));
  if (params?.storeroom_id) query.set('storeroom_id', String(params.storeroom_id));
  if (params?.location_id) query.set('location_id', String(params.location_id));
  if (params?.loan_date) query.set('loan_date', params.loan_date);
  return Object.fromEntries(query);
}

export async function exportLoans(params?: LoanExportParams): Promise<Blob> {
  const query = new URLSearchParams(loanExportFilters(params));
  if (params?.format) query.set('format', params.format);

  const qs = query.toString();
  return getBlob(`/loans/export${qs ? `?${qs}` : ''}`);
}
