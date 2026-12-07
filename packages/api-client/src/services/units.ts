import type {
  ScaleModelSupplyOutcome,
  Career,
  CareerQueryParams,
  CreateCareerPayload,
  CreateEquipmentUnitsPayload,
  EquipmentUnit,
  EquipmentUnitBarcodeResponse,
  EquipmentUnitQueryParams,
  EquipmentUnitStatus,
  PaginatedResponse,
  UpdateCareerPayload,
  UpdateEquipmentUnitPayload,
} from '@sgia/types';
import { del, get, getBlob, labelQuery, patch, post } from '../http';

function buildQuery(params?: object): string {
  const query = new URLSearchParams();
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue;
      query.set(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value));
    }
  }
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

function toPaginated<T>(res: any): PaginatedResponse<T> {
  const data: T[] = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
  const meta = res?.meta ?? {};
  return {
    data,
    meta: {
      currentPage: meta.current_page ?? meta.currentPage ?? 1,
      lastPage: meta.last_page ?? meta.lastPage ?? 1,
      perPage: meta.per_page ?? meta.perPage ?? (data.length || 15),
      total: meta.total ?? data.length,
    },
  };
}

// Unidades de equipo (equipo / maqueta)
export async function fetchProductUnits(
  productId: number,
  params?: Omit<EquipmentUnitQueryParams, 'product_id'>,
): Promise<PaginatedResponse<EquipmentUnit>> {
  const res = await get<any>(`/products/${productId}/units${buildQuery(params)}`);
  return toPaginated<EquipmentUnit>(res);
}

export async function createProductUnits(
  productId: number,
  payload: CreateEquipmentUnitsPayload,
): Promise<EquipmentUnit[]> {
  const res = await post<CreateEquipmentUnitsPayload, any>(`/products/${productId}/units`, payload);
  const data = res?.data ?? res;
  return Array.isArray(data) ? data : [data];
}

export async function fetchEquipmentUnits(
  params?: EquipmentUnitQueryParams,
): Promise<PaginatedResponse<EquipmentUnit>> {
  const res = await get<any>(`/equipment-units${buildQuery(params)}`);
  return toPaginated<EquipmentUnit>(res);
}

export async function fetchEquipmentUnitByCode(code: string): Promise<EquipmentUnit> {
  const res = await get<any>(`/equipment-units/by-code/${encodeURIComponent(code)}`);
  return res?.data ?? res;
}

export async function fetchEquipmentUnit(id: number): Promise<EquipmentUnit> {
  const res = await get<any>(`/equipment-units/${id}`);
  return res?.data ?? res;
}

export async function updateEquipmentUnit(
  id: number,
  payload: UpdateEquipmentUnitPayload,
): Promise<EquipmentUnit> {
  const res = await patch<UpdateEquipmentUnitPayload, any>(`/equipment-units/${id}`, payload);
  return res?.data ?? res;
}

export async function updateEquipmentUnitStatus(
  id: number,
  status: EquipmentUnitStatus,
): Promise<EquipmentUnit> {
  const res = await patch<{ status: EquipmentUnitStatus }, any>(`/equipment-units/${id}/status`, {
    status,
  });
  return res?.data ?? res;
}

export async function deleteEquipmentUnit(id: number): Promise<void> {
  return del<void>(`/equipment-units/${id}`);
}

/** Monta equipos disponibles en una unidad de maqueta; devuelve la maqueta con `components`. */
export async function attachEquipmentUnitComponents(id: number, unitIds: number[]): Promise<EquipmentUnit> {
  const res = await post<{ unit_ids: number[] }, any>(`/equipment-units/${id}/components`, { unit_ids: unitIds });
  return res?.data ?? res;
}

/** Usa un insumo en una unidad de maqueta (se descuenta del stock); devuelve la maqueta con `supplies`. */
export async function attachScaleModelSupply(id: number, productId: number, quantity: number): Promise<EquipmentUnit> {
  const res = await post<{ product_id: number; quantity: number }, any>(`/equipment-units/${id}/supplies`, {
    product_id: productId,
    quantity,
  });
  return res?.data ?? res;
}

/** Quita un insumo de la maqueta: `devuelto` vuelve al stock, `gastado` queda registrado como consumido. */
export async function detachScaleModelSupply(
  id: number,
  supplyId: number,
  outcome: ScaleModelSupplyOutcome,
): Promise<EquipmentUnit> {
  const res = await post<{ outcome: ScaleModelSupplyOutcome }, any>(
    `/equipment-units/${id}/supplies/${supplyId}/remove`,
    { outcome },
  );
  return res?.data ?? res;
}

/** Quita un equipo de la maqueta (vuelve a `disponible`); devuelve la maqueta con `components`. */
export async function detachEquipmentUnitComponent(id: number, componentId: number): Promise<EquipmentUnit> {
  const res = await del<any>(`/equipment-units/${id}/components/${componentId}`);
  return res?.data ?? res;
}

export async function fetchEquipmentUnitBarcode(id: number): Promise<EquipmentUnitBarcodeResponse> {
  const res = await get<any>(`/equipment-units/${id}/barcode`);
  const data = res?.data ?? res;
  return {
    barcode: data?.barcode ?? data?.code ?? '',
    svg: data?.barcode_svg ?? data?.svg ?? '',
    data_uri: data?.barcode_image_uri ?? data?.data_uri,
    html: data?.barcode_html ?? data?.html,
  };
}

export async function fetchEquipmentUnitTechnicalSheet(id: number): Promise<Blob> {
  return getBlob(`/equipment-units/${id}/technical-sheet`);
}

export async function fetchEquipmentUnitMaintenanceSheet(id: number): Promise<Blob> {
  return getBlob(`/equipment-units/${id}/maintenance-sheet`);
}

export async function fetchEquipmentUnitLabel(id: number): Promise<Blob> {
  return getBlob(`/equipment-units/${id}/label${labelQuery()}`);
}

export async function fetchProductLabel(id: number): Promise<Blob> {
  return getBlob(`/products/${id}/label${labelQuery()}`);
}

export async function downloadEquipmentUnitReports(id: number): Promise<Blob> {
  return getBlob(`/equipment-units/${id}/reports?format=pdf`);
}

export async function fetchIncidentEvidencePhoto(reportId: number): Promise<Blob> {
  return getBlob(`/incident-reports/${reportId}/evidence-photo`);
}

// Carreras
export async function fetchCareers(params?: CareerQueryParams): Promise<PaginatedResponse<Career>> {
  const res = await get<any>(`/careers${buildQuery(params)}`);
  return toPaginated<Career>(res);
}

export async function fetchCareer(id: number): Promise<Career> {
  const res = await get<any>(`/careers/${id}`);
  return res?.data ?? res;
}

export async function createCareer(payload: CreateCareerPayload): Promise<Career> {
  const res = await post<CreateCareerPayload, any>('/careers', payload);
  return res?.data ?? res;
}

export async function updateCareer(id: number, payload: UpdateCareerPayload): Promise<Career> {
  const res = await patch<UpdateCareerPayload, any>(`/careers/${id}`, payload);
  return res?.data ?? res;
}

export async function deleteCareer(id: number): Promise<void> {
  return del<void>(`/careers/${id}`);
}
