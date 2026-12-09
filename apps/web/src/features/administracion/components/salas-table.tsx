import { useState } from 'react';
import { useLocations, useStorerooms } from '@sgia/api-client';
import type { LocationEntity } from '@sgia/types';
import { Building2, ChevronLeft, ChevronRight, Edit2, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';
import { SectionTitle } from '@/components/ui/section-title';
import { SkeletonList } from '@/components/ui/skeleton-list';
import { TableFrame } from '@/components/ui/table-frame';
import { TableSearch } from '@/components/ui/table-search';
import { ICON_BUTTON_CLASS, ROW_CLASS, STICKY_COL_CLASS, TD_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TableToolbar } from '@/components/ui/table-toolbar';
import { CODE_CHIP_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { cn } from '@/lib/cn';
import { LocationFormDialog } from '@/features/ubicaciones/components/location-form-dialog';
import { locationTipoLabel } from '@/features/ubicaciones/lib/location-tipo';

/** Salas de la sede para el administrador: todas, con su pañol; alta y edición con el formulario de Ubicaciones. */
export function SalasTable() {
  const [search, setSearch] = useState('');
  const [tipo, setTipo] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LocationEntity | null>(null);

  const { data, isLoading, isError } = useLocations({
    search: search.trim() || undefined,
    tipo: tipo || undefined,
    per_page: 50,
    page,
  });
  const { data: storeroomsData } = useStorerooms({ per_page: 100 });
  const storerooms = storeroomsData?.data ?? [];
  const storeroomCode = (id: LocationEntity['storeroom_id']) =>
    storerooms.find((st) => String(st.id) === String(id))?.code ?? '—';

  const locations = data?.data ?? [];
  const meta = data?.meta;

  const toolbar = (
    <TableToolbar>
      <TableSearch
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Nombre o descripción…"
        label="Buscar sala"
      />
      <select
        value={tipo}
        onChange={(e) => {
          setTipo(e.target.value);
          setPage(1);
        }}
        aria-label="Filtrar por tipo"
        className={FILTER_CONTROL_CLASS}
      >
        <option value="">Todos los tipos</option>
        <option value="sala">Salas</option>
        <option value="panol">Pañoles</option>
        <option value="taller">Talleres</option>
        <option value="bodega">Bodegas</option>
      </select>
    </TableToolbar>
  );

  const footer =
    meta && meta.lastPage > 1 ? (
      <>
        <span className="font-mono">
          {meta.currentPage} / {meta.lastPage} · {meta.total} salas
        </span>
        <div className="flex gap-1">
          <Button size="icon" variant="secondary" aria-label="Página anterior" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="secondary" aria-label="Página siguiente" disabled={page >= meta.lastPage} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Button>
        </div>
      </>
    ) : undefined;

  return (
    <section aria-label="Salas y recintos" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle as="h2" icon={Building2}>
          Salas y recintos
        </SectionTitle>
        <Button
          variant="secondary"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Nueva sala
        </Button>
      </div>

      <TableFrame toolbar={toolbar} footer={footer}>
        {isLoading ? (
          <SkeletonList label="Cargando salas…" rows={5} columns={4} />
        ) : isError ? (
          <div className="p-3">
            <ErrorState>No se pudieron cargar las salas.</ErrorState>
          </div>
        ) : locations.length === 0 ? (
          <EmptyState icon={Building2} title="No se encontraron salas." />
        ) : (
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead className={TABLE_HEAD_CLASS}>
              <tr>
                {['Código', 'Nombre', 'Tipo', 'Pañol', 'Cajones', ''].map((h, i) => (
                  <th
                    key={h || 'actions'}
                    className={cn(TH_CLASS, i === 0 && `${STICKY_COL_CLASS} max-md:bg-zinc-50`, h === 'Cajones' && 'text-right')}
                  >
                    {h || <span className="sr-only">Acciones</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => (
                <tr key={loc.id} className={ROW_CLASS}>
                  <td className={`${TD_CLASS} ${STICKY_COL_CLASS} whitespace-nowrap`}>
                    {loc.code ? <span className={CODE_CHIP_CLASS}>{loc.code}</span> : '—'}
                  </td>
                  <td className={`${TD_CLASS} font-medium text-zinc-900 dark:text-zinc-100`}>{loc.nombre}</td>
                  <td className={`${TD_CLASS} text-zinc-600 dark:text-zinc-400`}>{locationTipoLabel(loc.tipo)}</td>
                  <td className={`${TD_CLASS} whitespace-nowrap font-code text-zinc-600 dark:text-zinc-400`}>{storeroomCode(loc.storeroom_id)}</td>
                  <td className={`${TD_CLASS} text-right font-mono`}>{loc.cajones_count ?? 0}</td>
                  <td className={`${TD_CLASS} text-right`}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(loc);
                        setFormOpen(true);
                      }}
                      className={ICON_BUTTON_CLASS}
                      aria-label={`Editar ${loc.nombre}`}
                    >
                      <Edit2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableFrame>

      <LocationFormDialog
        open={formOpen}
        location={editing}
        storerooms={storerooms}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
      />
    </section>
  );
}
