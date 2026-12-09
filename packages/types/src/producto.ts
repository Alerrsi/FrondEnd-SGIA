import type { PaginatedResponse } from './pagination';
import type { PurchaseRequestStatus } from './solicitud-compra';
export interface Ubicacion {
  id: number;
  sala: string;
  cajon: string;
  descripcion?: string | null;
}

export type LocationTipo = "sala" | "panol" | "taller" | "bodega";

export interface LocationEntity {
  id: number;
  /** Código corto de la sala (`L206`, `PCENTRAL`): solo A-Z0-9, máx. 10. No se puede cambiar una vez creado. */
  code: string;
  nombre: string;
  tipo: LocationTipo | string;
  sala?: string;
  cajon?: string | null;
  descripcion?: string | null;
  storeroom_id?: string | null;
  building?: string | null;
  floor?: string | null;
  /** Medidas del plano de la sala en cm (REQ-22); `null` si aún no se definen. */
  map_width_cm?: number | null;
  map_height_cm?: number | null;
  cajones_count?: number;
  cajones?: CajonEntity[];
  created_by?: number | null;
  updated_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CajonEntity {
  id: number;
  codigo: string;
  /** Código completo del cajón para escaneo y etiqueta: `{código sala}-{codigo normalizado}` (`L206-RACK-R1`). */
  barcode?: string | null;
  descripcion?: string | null;
  location_id: number;
  /** Sala del cajón; trae `code` cuando el backend la carga. */
  location?: LocationEntity;
  /** Estante del mapa donde está el cajón (REQ-22), de la misma sala. */
  estante_id?: number | null;
  estante?: { id: number; codigo: string } | null;
  /** Marcado como lleno a mano (docs/cajones-llenos.md); informativo, no bloquea asignar productos. */
  lleno?: boolean;
  products_count?: number;
  created_by?: number | null;
  updated_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface LocationQueryParams {
  search?: string;
  tipo?: LocationTipo | string;
  /** Solo las ubicaciones de ese pañol. */
  storeroom_id?: number;
  per_page?: number;
  page?: number;
}

export interface CajonQueryParams {
  location_id?: number;
  /** REQ-22: cajones de un estante del mapa. */
  estante_id?: number;
  /** REQ-22: solo cajones sin estante (para asignarlos desde el mapa). */
  sin_estante?: boolean;
  search?: string;
  per_page?: number;
  page?: number;
}

export interface CreateLocationPayload {
  storeroom_id?: string;
  building?: string;
  floor?: string;
  nombre: string;
  /** Código de sala (solo al crear). Si no viene, el backend lo sugiere desde el nombre. */
  code?: string;
  tipo?: LocationTipo | string;
  descripcion?: string;
}

export interface UpdateLocationPayload {
  storeroom_id?: string;
  building?: string;
  floor?: string;
  nombre?: string;
  tipo?: LocationTipo | string;
  descripcion?: string;
  map_width_cm?: number;
  map_height_cm?: number;
}

export interface CreateCajonPayload {
  location_id: number;
  /** Sin código el backend genera el siguiente libre (`A1-3`, `CAJ-2`). */
  codigo?: string;
  descripcion?: string;
  estante_id?: number | null;
  lleno?: boolean;
}

export interface UpdateCajonPayload {
  location_id?: number;
  codigo?: string;
  descripcion?: string;
  estante_id?: number | null;
  /** Marca o desmarca el cajón como lleno (`DIR-01`, `PAN-01`). */
  lleno?: boolean;
}

export interface ProductLocationDetailResponse {
  product_id: number;
  product_name: string;
  cajon?: CajonEntity | null;
  location?: LocationEntity | null;
}

export interface Producto {
  id: number;
  nombre: string;
  name?: string;
  codigoBarras: string;
  barcode?: string;
  description?: string | null;
  categoria?: string;
  marca?: string | null;
  modelo?: string | null;
  stock: number;
  quantity?: number;
  /** Disponible en el pañol pedido con `storeroom_id`; ausente si no se pidió. */
  available_in_storeroom?: number;
  stockCritico: number;
  stock_minimo?: number;
  ubicacion: Ubicacion;
  location?: LocationEntity | Ubicacion | null;
  location_id?: number | null;
  cajon_id?: number | null;
  cajon?: CajonEntity | null;
  supplier_id?: number | null;
  supplier?: { id?: number; name?: string } | null;
  area?: string | null;
  photo_url?: string | null;
  has_photo?: boolean;
  type?: "equipo" | "insumo" | "maqueta";
  category_id?: number | null;
  /** Código `Art` del maestro de artículos de Oracle (p. ej. OF33075). Opcional y único. */
  master_code?: string | null;
  oracle_category_id?: number | null;
  codigo_activo?: string | null;
  oracle_category?: { id: number; name: string } | null;
  career_id?: number | null;
  maintenance_priority?: "A" | "B" | "C" | null;
  requires_calibration?: boolean;
  maintenance_frequency_months?: number | null;
  reference_price?: number | null;
  quantity_in_repair?: number;
  quantity_written_off?: number;
  activo: boolean;
  is_active?: boolean;
  createdAt: string;
  created_at?: string;
  updatedAt: string;
  updated_at?: string;
}

export interface CreateProductoPayload {
  type?: "equipo" | "insumo" | "maqueta";
  category_id?: number;
  master_code?: string | null;
  oracle_category_id?: number | null;
  codigo_activo?: string | null;
  career_id?: number;
  maintenance_priority?: "A" | "B" | "C";
  requires_calibration?: boolean;
  maintenance_frequency_months?: number;
  reference_price?: number;
  /**
   * Por unidad a crear (equipos y maquetas): `codigo_activo` propio y, en maquetas, `component_unit_ids` (equipos
   * disponibles que se montan) y `supplies` (insumos que se descuentan del stock).
   */
  units?: Array<{
    serial_number?: string;
    codigo_activo?: string | null;
    component_unit_ids?: number[];
    supplies?: Array<{ product_id: number; quantity: number }>;
  }>;
  /** Marca y modelo (opcionales); salen en las fichas PDF. */
  brand?: string | null;
  model?: string | null;
  name?: string;
  nombre?: string;
  description?: string;
  descripcion?: string;
  barcode?: string;
  codigoBarras?: string;
  quantity?: number;
  cantidad?: number;
  stock?: number;
  stock_minimo?: number;
  stockCritico?: number;
  carrera_codigo?: string;
  carrera?: string;
  categoria_id?: number;
  panol_id?: number;
  supplier_id?: number;
  location_id?: number;
  cajon_id?: number;
  sala?: string;
  cajon?: string;
  area?: string;
  photo_url?: string;
  is_active?: boolean;
  activo?: boolean;
  categoria?: string;
  marca?: string;
  modelo?: string;
  ubicacionId?: number;
}

export interface UpdateProductoPayload {
  type?: "equipo" | "insumo" | "maqueta";
  /** `null` borra la marca o el modelo. */
  brand?: string | null;
  model?: string | null;
  category_id?: number;
  master_code?: string | null;
  oracle_category_id?: number | null;
  codigo_activo?: string | null;
  career_id?: number;
  maintenance_priority?: "A" | "B" | "C";
  requires_calibration?: boolean;
  maintenance_frequency_months?: number;
  reference_price?: number;
  name?: string;
  nombre?: string;
  description?: string;
  descripcion?: string;
  barcode?: string;
  codigoBarras?: string;
  quantity?: number;
  cantidad?: number;
  stock?: number;
  stock_minimo?: number;
  stockCritico?: number;
  carrera_codigo?: string;
  carrera?: string;
  categoria_id?: number;
  panol_id?: number;
  supplier_id?: number;
  location_id?: number;
  cajon_id?: number;
  sala?: string;
  cajon?: string;
  area?: string;
  photo_url?: string;
  is_active?: boolean;
  activo?: boolean;
}

export interface ExtraerFacturaPayload {
  archivo?: File;
  factura?: File;
}

export interface BorradorProducto {
  nombre?: string;
  name?: string;
  codigoBarras?: string;
  barcode?: string;
  categoria?: string;
  marca?: string;
  modelo?: string;
  stock?: number;
  quantity?: number;
  price?: number;
  precio?: number;
}

export interface InvoiceScanResponse {
  message?: string;
  invoice_number?: string;
  numero_factura?: string;
  supplier_detected?: string;
  supplier_name?: string;
  supplier_id?: number;
  supplier?: { id?: number; name?: string };
  proveedor?: { id?: number; nombre?: string };
  products?: BorradorProducto[];
  draft_products?: BorradorProducto[];
  productos?: BorradorProducto[];
  items?: BorradorProducto[];
}

export interface ProductoParams {
  search?: string;
  query?: string;
  carrera?: string;
  categoria_id?: number;
  panol_id?: number;
  /** Suma `available_in_storeroom` a cada producto (existencias del pañol elegido). */
  storeroom_id?: number;
  area?: string;
  is_active?: boolean;
  supplier_id?: number;
  location_id?: number;
  cajon_id?: number;
  ubicacionId?: number;
  sala?: string;
  cajon?: string;
  type?: "equipo" | "insumo" | "maqueta";
  critical_only?: boolean;
  soloStockCritico?: boolean;
  page?: number;
  per_page?: number;
  perPage?: number;
}

export interface ProductLocationPayload {
  location_id?: number;
  cajon_id?: number;
  sala?: string;
  cajon?: string;
  descripcion?: string;
}

export interface ProductConditionPayload {
  action: "send_to_repair" | "repaired" | "write_off";
  quantity: number;
  source?: "stock" | "repair";
}

export interface ProductBarcodeResponse {
  barcode: string;
  svg: string;
  data_uri?: string;
  html?: string;
}

/** Totales reales de alertas, calculados contra el stock del inventario (no dependen de la página). */
export interface StockAlertCounts {
  active: number;
  critical: number;
  warning: number;
  resolved: number;
}

/** Respuesta de `GET /api/alerts/critical-stock`. */
export interface CriticalStockAlertList extends PaginatedResponse<CriticalStockAlert> {
  counts?: StockAlertCounts;
}

export interface CriticalStockAlert {
  id: number;
  product_id: number;
  product?: Producto;
  producto?: Producto;
  product_name?: string;
  /** Stock real del producto al listar (lo envía la API). */
  current_stock?: number;
  stock?: number;
  stock_minimo?: number;
  alert_type: "warning" | "critical";
  /** Solicitud de compra abierta (no cancelada ni facturada) que ya incluye el producto. */
  open_purchase_request?: {
    id: number;
    code: string;
    status: PurchaseRequestStatus;
  } | null;
  is_resolved: boolean;
  resolved_at?: string | null;
  resolved_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CriticalStockAlertQueryParams {
  alert_type?: "warning" | "critical";
  is_resolved?: boolean;
  /** Campana: sin las alertas que el usuario quitó (lista y `counts`), docs/exportaciones-y-campana.md. */
  exclude_dismissed?: boolean;
  /** Nombre o código del producto (docs/centro-reportes.md, decisión 14). */
  search?: string;
  per_page?: number;
  page?: number;
}
