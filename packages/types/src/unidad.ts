import type { CajonEntity } from './producto';

/** `en_maqueta`: equipo montado en una unidad de maqueta (`parent_unit_id`); no se presta por separado. */
export type EquipmentUnitStatus = 'disponible' | 'prestado' | 'en_reparacion' | 'dado_de_baja' | 'en_maqueta';

export type UnitReturnCondition = 'bueno' | 'regular' | 'danado' | 'extraviado';

export type ProductType = 'equipo' | 'insumo' | 'maqueta';

export type MaintenancePriority = 'A' | 'B' | 'C';

export type IncidentRequestType = 'falla' | 'reposicion' | 'mantencion';

export interface EquipmentUnitActiveLoan {
  id: number;
  code?: string;
  borrower_name?: string | null;
  loan_date?: string | null;
}

export interface EquipmentUnit {
  id: number;
  code: string;
  serial_number?: string | null;
  codigo_activo?: string | null;
  status: EquipmentUnitStatus;
  product_id: number;
  product?: { id: number; name: string; type?: ProductType; brand?: string | null; model?: string | null } | null;
  /** Unidad de maqueta en la que está montado. */
  parent_unit_id?: number | null;
  parent_unit?: { id: number; code: string; product_name?: string | null } | null;
  /** Equipos montados (solo en el detalle de una unidad de maqueta). */
  components?: EquipmentUnit[];
  /** Insumos usados (solo en el detalle de una unidad de maqueta). */
  supplies?: ScaleModelSupply[];
  cajon_id?: number | null;
  cajon?: CajonEntity | null;
  last_maintenance_at?: string | null;
  next_maintenance_at?: string | null;
  active_loan?: EquipmentUnitActiveLoan | null;
  created_at?: string;
  updated_at?: string;
}

/** Insumo usado en una unidad de maqueta; su cantidad salió del stock del insumo. */
export interface ScaleModelSupply {
  id: number;
  product_id: number;
  product_name?: string | null;
  barcode?: string | null;
  brand?: string | null;
  model?: string | null;
  quantity: number;
  /** Al quitarlo: `devuelto` (volvió al stock) o `gastado` (se consumió). */
  removed_at?: string | null;
  removal_outcome?: ScaleModelSupplyOutcome | null;
  created_at?: string;
}

export type ScaleModelSupplyOutcome = 'devuelto' | 'gastado';

export interface EquipmentUnitQueryParams {
  product_id?: number;
  product_type?: 'equipo' | 'maqueta';
  status?: EquipmentUnitStatus;
  cajon_id?: number;
  location_id?: number;
  storeroom_id?: string;
  search?: string;
  maintenance_due?: boolean;
  per_page?: number;
  page?: number;
}

export interface CreateEquipmentUnitsPayload {
  code?: string;
  serial_number?: string;
  count?: number;
  serial_numbers?: string[];
  codigo_activo?: string;
  cajon_id: number;
}

export interface UpdateEquipmentUnitPayload {
  code?: string;
  codigo_activo?: string | null;
  serial_number?: string | null;
  cajon_id?: number;
  last_maintenance_at?: string | null;
  next_maintenance_at?: string | null;
}

export interface EquipmentUnitBarcodeResponse {
  barcode: string;
  svg: string;
  data_uri?: string;
  html?: string;
}

export interface Career {
  is_active?: boolean;
  id: number;
  name: string;
  code?: string | null;
  level: 'tecnico' | 'profesional';
  level_label?: string;
  /** Área académica (`Informática, Ciberseguridad y Telecomunicaciones`, …). */
  area?: string | null;
  /** Pañol sugerido al pedir préstamos para esta carrera. */
  storeroom_id?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface CareerQueryParams {
  include_inactive?: boolean;
  level?: 'tecnico' | 'profesional';
  search?: string;
  per_page?: number;
  page?: number;
}

export interface CreateCareerPayload {
  name: string;
  level: 'tecnico' | 'profesional';
  code?: string;
}

export type UpdateCareerPayload = Partial<CreateCareerPayload> & { is_active?: boolean };

export interface CategoryPayload {
  name?: string;
  description?: string | null;
  is_active?: boolean;
}

export interface Category {
  id: number;
  name: string;
  is_active?: boolean;
  description?: string | null;
}

/** Descripción de categoría del maestro de artículos de Oracle (`Descr Categoria`). */
export interface OracleCategory {
  id: number;
  name: string;
}

export interface CreateOracleCategoryPayload {
  name: string;
}

export interface CategoryQueryParams {
  include_inactive?: boolean;
  search?: string;
  per_page?: number;
  page?: number;
}
