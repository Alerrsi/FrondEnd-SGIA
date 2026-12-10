import type { Student } from './estudiante';

export const LoanStatus = {
  EN_PROCESO: 'en_proceso',
  PROCESADA: 'procesada',
  RECHAZADA: 'rechazada',
  PENDIENTE: 'pendiente',
  PREPARADO: 'preparado',
  ENTREGADO: 'entregado',
  ACTIVO: 'activo',
  DEVUELTO: 'devuelto',
  ATRASADO: 'atrasado',
} as const;

export type LoanStatus = (typeof LoanStatus)[keyof typeof LoanStatus];

export type LoanOrigin = 'remoto' | 'presencial';

export interface ItemPrestamo {
  id?: number;
  prestamoId?: number;
  productoId?: number;
  product_id?: number;
  cantidad?: number;
  quantity?: number;
  nombre?: string;
  name?: string;
  productoNombre?: string;
  codigoBarras?: string;
  barcode?: string;
  stockActual?: number;
  current_stock?: number;
  sala?: string;
  cajon?: string;
  devuelto?: boolean;
  delivered_quantity?: number;
  returned_quantity?: number;
  /** Insumo devuelto como `consumido`: cuántos se gastaron. */
  consumed_quantity?: number;
  units?: LoanItemUnit[];
}

export interface LoanItemUnit {
  id: number;
  code: string;
  serial_number?: string | null;
  status: string;
  returned_at?: string | null;
  return_condition?: 'bueno' | 'regular' | 'danado' | 'extraviado' | null;
  /** Cajón donde está guardada la unidad. */
  cajon?: LoanPlaceCajon | null;
  /** Sala o taller del cajón. */
  location?: LoanPlaceLocation | null;
  /** Informe de novedades sin cerrar más reciente (`GET /loans`, `/loans/{id}`). */
  open_incident_report?: { id: number; code: string } | null;
}

export interface LoanPlaceCajon {
  id: number;
  codigo: string;
  /** Código completo del cajón (`L206-RACK-R1`). */
  barcode?: string | null;
  descripcion?: string | null;
}

export interface LoanPlaceLocation {
  id: number;
  nombre: string;
  tipo?: string | null;
  storeroom_id?: number | null;
}

/** Unidad propuesta o disponible en la revisión de una solicitud remota. */
export interface LoanReviewUnit {
  id: number;
  code: string;
  serial_number?: string | null;
  status: string;
  cajon?: LoanPlaceCajon | null;
  location?: LoanPlaceLocation | null;
}

export interface LoanReviewItem {
  item_id: number;
  product_id: number | null;
  name: string;
  quantity: number;
  /** `true` en equipos y maquetas; los insumos no eligen unidades. */
  has_units: boolean;
  available_quantity: number;
  /** Lo que falta para cubrir la cantidad: `max(0, quantity - available_quantity)`. */
  shortage: number;
  /** Ubicación del producto: solo insumos. */
  location?: LoanPlaceLocation | null;
  cajon?: LoanPlaceCajon | null;
  /** Las unidades que tomaría la asignación automática. */
  suggested_units: LoanReviewUnit[];
  /** Todas las unidades disponibles del pañol, incluidas las propuestas. */
  available_units: LoanReviewUnit[];
  /** Solo al entregar: asignadas que aún no vuelven al pañol; `suggested_units` ya trae su reemplazo. */
  missing_units?: LoanReviewUnit[];
}

/** Respuesta de `GET /api/loans/{id}/review`. */
export interface LoanReview {
  loan_id: number;
  code: string;
  status: string;
  storeroom?: { id: number; name: string } | null;
  can_approve: boolean;
  items: LoanReviewItem[];
}

export interface PrestamoEvento {
  id?: number | string;
  titulo?: string;
  evento?: string;
  fecha: string;
  usuario?: string | null;
  rol?: string | null;
  descripcion?: string | null;
  tipo?: 'solicitud' | 'aprobacion' | 'entrega' | 'devolucion' | 'rechazo' | 'incidente';
}

export interface Prestamo {
  id: number;
  codigo?: string;
  code?: string;
  solicitanteId?: number;
  solicitanteNombre?: string;
  solicitanteEmail?: string;
  solicitanteRun?: string;
  usuarioId?: number;
  usuario?: { name?: string; email?: string } | null;
  user_id?: number;
  tipo?: string;
  /** Estudiante ligado al préstamo presencial (REQ-20). */
  student_id?: number | null;
  student?: Student | null;
  items: Array<{
    id?: number;
    prestamoId?: number;
    productoId: number;
    product_id?: number;
    cantidad: number;
    quantity?: number;
    nombre?: string;
    productoNombre?: string;
    codigoBarras?: string;
    stockActual?: number;
    sala?: string;
    cajon?: string;
    devuelto?: boolean;
    delivered_quantity?: number;
    returned_quantity?: number;
    units?: LoanItemUnit[];
    /** Cajón registrado del producto (insumos: la devolución debe guardarse ahí). */
    cajon_id?: number | null;
    /** Código completo de ese cajón (`PCENTRAL-CAJON-A1`), si la API lo envía. */
    cajon_barcode?: string | null;
  }>;
  origen: LoanOrigin | string;
  estado: LoanStatus | string;
  status?: LoanStatus | string;
  status_label?: string;
  asignatura?: string | null;
  subject?: string | null;
  carrera?: string | null;
  career_id?: number | null;
  career?: {
    id: number;
    name: string;
    code?: string | null;
    level?: string | null;
  } | null;
  sala?: string | null;
  room?: string | null;
  bloqueHorario?: string | null;
  fechaPrestamo?: string | null;
  fechaSolicitud?: string | null;
  fechaSolicitada?: string | null;
  loan_date?: string | null;
  due_date?: string | null;
  time_block?: string | null;
  /** `HH:MM`; `null` en préstamos anteriores a la solicitud con horario. */
  start_time?: string | null;
  end_time?: string | null;
  storeroom_id?: number | null;
  storeroom?: { id: number; name: string; code?: string | null } | null;
  location_id?: number | null;
  /** Laboratorio (sala o taller) donde se usa el material. */
  location?: { id: number; nombre: string; tipo?: string | null } | null;
  /** Profesor que hizo la solicitud (el usuario autenticado). */
  teacher?: { id: number; name: string } | null;
  fechaDevolucion?: string | null;
  return_date?: string | null;
  returned_at?: string | null;
  fechaEntrega?: string | null;
  motivoRechazo?: string | null;
  rejection_reason?: string | null;
  observaciones?: string | null;
  notes?: string | null;
  procesadoPorId?: number | null;
  procesadoPorNombre?: string | null;
  tramitadoAt?: string | null;
  processed_at?: string | null;
  diasAtraso?: number;
  allowed_transitions?: string[];
  eventos?: PrestamoEvento[];
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export interface CreatePrestamoPayload {
  items: Array<{
    product_id?: number;
    productoId?: number;
    quantity?: number;
    cantidad?: number;
  }>;
  origen?: LoanOrigin;
  asignatura?: string;
  subject?: string;
  /** Obligatorio al solicitar un préstamo. */
  career_id: number;
  sala?: string;
  room?: string;
  fechaSolicitada?: string;
  loan_date?: string;
  fecha?: string;
  /** Solicitud con horario (`HH:MM`); el término debe ser posterior al inicio. */
  start_time?: string;
  end_time?: string;
  /** Pañol que prepara la solicitud. */
  storeroom_id?: number;
  /** Laboratorio (`sala` o `taller` de ese pañol). Reemplaza al texto libre `room`. */
  location_id?: number;
  /** Solo clientes antiguos: con `start_time`/`end_time` el backend lo regenera. */
  time_block?: string;
  /** Vencimiento opcional (`AAAA-MM-DD`), no anterior a `loan_date`; por defecto, la misma fecha. */
  due_date?: string;
  notes?: string;
}

export type RemoteLoanRequestPayload = CreatePrestamoPayload;

export interface AprobarPrestamoPayload {
  return_date?: string;
  fechaDevolucion?: string;
  notes?: string;
  observaciones?: string;
  /** Unidades elegidas por ítem; los ítems no incluidos se asignan automáticamente. */
  items?: Array<{ item_id: number; unit_ids: number[] }>;
}

export interface RechazarPrestamoPayload {
  rejection_reason?: string;
  motivoRechazo?: string;
  motivo?: string;
}

export interface LoanCheckoutPayload {
  /**
   * Obligatorio solo cuando no se envía `student_id` ni `student_rut`; con RUT nuevo es el nombre
   * con el que el backend crea al estudiante.
   */
  borrower_name?: string;
  /** Estudiante existente (`GET /api/students/by-rut/{rut}` → 200). Excluyente con `student_rut`. */
  student_id?: number;
  /** RUT sin estudiante registrado: el backend lo crea. Excluyente con `student_id`. */
  student_rut?: string;
  due_date?: string;
  solicitante?: string;
  borrower_document?: string;
  credencial?: string;
  docente_run?: string;
  credential_code?: string;
  /** Obligatorio en el préstamo presencial. */
  career_id: number;
  subject?: string;
  asignatura?: string;
  room?: string;
  sala?: string;
  loan_date?: string;
  fecha?: string;
  time_block?: string;
  notes?: string;
  storeroom_id?: string;
  items: Array<{
    barcode?: string;
    product_id?: number;
    quantity: number;
    unit_ids?: number[];
  }>;
}

/** `consumido`: solo insumos; se gastó y no vuelve al stock. */
export type LoanReturnCondition = 'bueno' | 'regular' | 'dañado' | 'danado' | 'optimo' | 'extraviado' | 'consumido';

/** Unidad devuelta y el cajón escaneado donde se guarda (sin cajón solo si está extraviada). */
export interface LoanCheckinUnit {
  id: number;
  cajon_id?: number;
  /** Detalle del daño: nota técnica de la mantención (con `send_to_maintenance`). */
  notes?: string;
}

/**
 * Fila de devolución (`docs/codigos-ubicacion.md`). Equipo/maqueta: `units`; insumo: `cajon_id`
 * (debe ser su cajón registrado). Varias filas pueden apuntar al mismo ítem con distinta condición.
 */
export interface LoanCheckinItem {
  item_id?: number;
  product_id?: number;
  condition: LoanReturnCondition;
  damaged?: boolean;
  /** Equipo/maqueta: devuelve sin cajón, `en_reparacion`, y abre una mantención correctiva. */
  send_to_maintenance?: boolean;
  units?: LoanCheckinUnit[];
  cajon_id?: number;
  /** Solo con `consumido`: cuántos se gastaron (por defecto, todo); el resto vuelve con `cajon_id`. */
  consumed_quantity?: number;
}

export interface LoanCheckinPayload {
  loan_id: number;
  general_notes?: string;
  items: LoanCheckinItem[];
}

export interface LoanExportParams {
  start_date?: string;
  end_date?: string;
  from_date?: string;
  to_date?: string;
  status?: string;
  /** Código o asignatura, como el `search` del listado. */
  search?: string;
  career_id?: number;
  storeroom_id?: number;
  location_id?: number;
  /** Fecha de la actividad (`AAAA-MM-DD`). */
  loan_date?: string;
  format: 'pdf' | 'excel' | 'xlsx';
}

export interface LoanParams {
  page?: number;
  per_page?: number;
  perPage?: number;
  search?: string;
  status?: LoanStatus | string;
  estado?: LoanStatus | string;
  /** `false`: solo préstamos sin devolver (`returned_at` nulo); `true`: solo devueltos. */
  devuelto?: boolean;
  /** `true`: solo entregados, sin devolver y vencidos. */
  atrasado?: boolean;
  tipo?: LoanOrigin | string;
  type?: LoanOrigin | string;
  origen?: LoanOrigin | string;
  insumo?: string;
  product?: string;
  profesor?: string;
  teacher?: string;
  borrower?: string;
  run?: string;
  docente?: string;
  asignatura?: string;
  subject?: string;
  career_id?: number;
  /** Pañol que prepara el préstamo. */
  storeroom_id?: number;
  /** Laboratorio (sala o taller). */
  location_id?: number;
  /** Fecha de la actividad (`AAAA-MM-DD`). */
  loan_date?: string;
  sala?: string;
  room?: string;
  start_date?: string;
  end_date?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
}

export type PrestamoParams = LoanParams;

/** Cola del pañol (`GET /api/loans/pending`). `storeroom_id` solo lo aplica el backend para `AD-01`. */
export interface PendingLoanParams {
  storeroom_id?: number;
  per_page?: number;
  page?: number;
}

/** Unidad que el docente tiene en préstamo (entregada y sin devolver): selector del informe de novedades. */
export interface LoanedUnit {
  code: string;
  name: string;
  loanCode: string | null;
}

export interface LoanRequestQueryParams {
  status?: string;
  estado?: string;
  storeroom_id?: number;
  career_id?: number;
  /** `AAAA-MM-DD`. */
  loan_date?: string;
  per_page?: number;
  page?: number;
}

export interface DeliverLoanPayload {
  items?: Array<{ item_id: number; unit_ids: number[] }>;
}
