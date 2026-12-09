import { Fragment, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ChevronRight, Cpu, Download, MapPin, MoreHorizontal, RefreshCw } from 'lucide-react';
import type { Equipo } from '@sgia/types';
import {
  productEstadoForEquipmentStatus,
  useCareers,
  useDownloadTechnicalSheet,
  useEquipmentUnits,
  useEquipos,
  type ReportParams,
} from '@sgia/api-client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/lib/toast';

import { EquipmentCareerList } from '../components/equipment-career-list';
import { EquipmentMetricsStrip } from '../components/equipment-metrics-strip';
import { EquipoStatusBadge } from '../components/equipo-status-badge';
import { EquipmentUnitSheets } from '../components/equipment-unit-sheets';
import { downloadBlob } from '../utils/download';
import { ErrorState } from '@/components/ui/error-state';
import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';
import { MobileRow } from '@/components/ui/mobile-row';
import { PageHeader } from '@/components/ui/page-header';
import { ExportExcelButton } from '@/components/shared/export-excel-button';
import { SkeletonRows } from '@/components/ui/skeleton-rows';
import { TableFrame } from '@/components/ui/table-frame';
import { TableSearch } from '@/components/ui/table-search';
import { ICON_BUTTON_CLASS, ROW_CLASS, STICKY_COL_CLASS, TD_CLASS, TH_CLASS } from '@/components/ui/table-styles';
import { TableToolbar } from '@/components/ui/table-toolbar';
import { CODE_CHIP_CLASS, STATE_TEXT_CLASS, TABLE_HEAD_CLASS } from '@/components/ui/typography';
import { cn } from '@/lib/cn';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import type { CareerFilter } from '@/features/mantenciones/lib/career-filter';

const equipoCode = (item: Equipo) => item.codigo || item.sku || `EQ-${item.id.toString().padStart(4, '0')}`;

export default function EquiposPage() {
  const { id: paramId } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const directId = paramId || searchParams.get('id');

  const { data: rawEquipos, isLoading, isError, refetch } = useEquipos();
  const downloadSheetMutation = useDownloadTechnicalSheet();
  const { data: careersPage } = useCareers({ per_page: 100 });
  // Misma consulta que la franja de Mantenciones: unidades con la mantención vencida.
  const due = useEquipmentUnits({ maintenance_due: true, per_page: 1 });

  const [globalFilter, setGlobalFilter] = useState('');
  // El servidor también busca por código de unidad (`EQP-AP-012456-01`) y de activo, que la fila no trae.
  const serverSearch = useDebouncedValue(globalFilter.trim(), 300);
  const { data: serverMatches } = useEquipos(serverSearch ? { search: serverSearch } : undefined);
  const serverMatchIds = useMemo(
    () => new Set(serverSearch && serverSearch === globalFilter.trim() ? (serverMatches ?? []).map((e) => e.id) : []),
    [serverMatches, serverSearch, globalFilter],
  );
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('todos');
  const [career, setCareer] = useState<CareerFilter>(null);

  // Tipos de equipo desplegados; `/equipos/:id` o `?id=` llega con ese desplegado.
  const [expandedIds, setExpandedIds] = useState<Set<number>>(() => new Set(directId ? [Number(directId)] : []));
  const toggleExpanded = (id: number) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const equipos = useMemo(() => {
    return Array.isArray(rawEquipos) ? rawEquipos : [];
  }, [rawEquipos]);

  // Extraer categorías únicas para el filtro
  const categories = useMemo(() => {
    const set = new Set<string>();
    equipos.forEach((e) => {
      if (e.categoria) set.add(e.categoria);
    });
    return Array.from(set);
  }, [equipos]);

  // Filtrado de datos
  const filteredData = useMemo(() => {
    return equipos.filter((item) => {
      const itemStatus = (item.estado ?? item.status ?? 'operativo').toLowerCase();
      if (statusFilter !== 'todos' && itemStatus !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'todos' && item.categoria !== categoryFilter) {
        return false;
      }
      if (career !== null && (item.careerId ?? 'none') !== career) {
        return false;
      }
      if (globalFilter.trim()) {
        const query = globalFilter.toLowerCase();
        const code = (item.codigo ?? item.sku ?? '').toLowerCase();
        const name = item.nombre.toLowerCase();
        const brand = (item.marca ?? '').toLowerCase();
        const model = (item.modelo ?? '').toLowerCase();
        const location = (item.ubicacion ?? '').toLowerCase();
        return (
          serverMatchIds.has(item.id) ||
          code.includes(query) ||
          name.includes(query) ||
          brand.includes(query) ||
          model.includes(query) ||
          location.includes(query)
        );
      }
      return true;
    });
  }, [equipos, statusFilter, categoryFilter, career, globalFilter, serverMatchIds]);

  // Filtros de la pantalla con los nombres de `/products/export` (docs/centro-reportes.md, decisión 14). La
  // categoría se elige por nombre: se envía el `oracle_category_id` de un equipo de esa categoría. «Falla
  // crítica» no tiene equivalente en el servidor y no filtra el Excel.
  const exportParams = useMemo<ReportParams>(() => {
    const categoryId =
      categoryFilter === 'todos' ? undefined : equipos.find((e) => e.categoria === categoryFilter)?.categoriaId;
    return {
      search: globalFilter.trim() || undefined,
      oracle_category_id: categoryId,
      estado: statusFilter === 'todos' ? undefined : productEstadoForEquipmentStatus(statusFilter),
    };
  }, [equipos, categoryFilter, globalFilter, statusFilter]);

  const handleQuickDownloadPdf = async (equipo: Equipo) => {
    try {
      const blob = await downloadSheetMutation.mutateAsync(equipo.id);
      const filename = `fichas-tecnicas-${equipo.codigo || `eq-${equipo.id}`}.pdf`;
      downloadBlob(blob, filename);
      toast.success('Fichas técnicas descargadas');
    } catch {
      toast.error('Error al descargar las fichas técnicas');
    }
  };

  const columns = useMemo<ColumnDef<Equipo>[]>(
    () => [
      {
        id: 'expandir',
        header: () => <span className="sr-only">Equipos</span>,
        cell: ({ row }) => {
          const item = row.original;
          const expanded = expandedIds.has(item.id);
          return (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation(); // la fila también despliega
                toggleExpanded(item.id);
              }}
              aria-expanded={expanded}
              aria-label={`${expanded ? 'Ocultar' : 'Ver'} equipos de ${item.nombre}`}
              title={expanded ? 'Ocultar equipos' : 'Ver equipos y sus fichas'}
              className={ICON_BUTTON_CLASS}
            >
              <ChevronRight aria-hidden="true" className={cn('h-4 w-4', expanded && 'rotate-90')} />
            </button>
          );
        },
      },
      {
        accessorKey: 'codigo',
        header: 'Código',
        cell: ({ row }) => {
          const item = row.original;
          const code = equipoCode(item);
          return (
            <div className="flex items-center gap-1.5">
              <span className={CODE_CHIP_CLASS}>
                {code}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: 'nombre',
        header: 'Tipo de equipo',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col">
              <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100 leading-tight">
                {item.nombre}
              </span>
              {(item.marca || item.modelo) && (
                <span className="text-[13px] text-zinc-500 dark:text-zinc-400">
                  {[item.marca, item.modelo].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'categoria',
        header: 'Ubicación',
        cell: ({ row }) => {
          const item = row.original;
          return (
            <span className="flex items-center gap-1 text-[13px] text-zinc-600 dark:text-zinc-400" title={item.ubicacion}>
              <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-zinc-400" />
              <span className="max-w-36 truncate">{item.ubicacion ?? 'Sin ubicación'}</span>
            </span>
          );
        },
      },
      {
        id: 'unidades',
        header: 'Unidades',
        cell: ({ row }) => {
          const u = row.original.unidades;
          if (!u) return <span className="text-[13px] text-zinc-500 dark:text-zinc-400">—</span>;
          const others = [
            u.enMantencion > 0 && `${u.enMantencion} en mantención`,
            u.baja > 0 && `${u.baja} de baja`,
          ].filter(Boolean);
          return (
            <div className="flex flex-col gap-0.5 whitespace-nowrap font-mono text-[13px]">
              <span className="text-zinc-900 dark:text-zinc-100">{u.disponibles} disponibles</span>
              {others.length > 0 && (
                <span className="text-zinc-500 dark:text-zinc-400">{others.join(' · ')}</span>
              )}
            </div>
          );
        },
      },
      {
        id: 'acciones',
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            // El menú no debe desplegar la fila.
            <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={ICON_BUTTON_CLASS}
                    aria-label={`Opciones para ${item.nombre}`}
                  >
                    <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleQuickDownloadPdf(item)}>
                    <Download aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Descargar todas sus fichas (PDF)</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [expandedIds, downloadSheetMutation],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 15,
      },
    },
  });

  const toolbar = (
    <TableToolbar>
      <TableSearch
        value={globalFilter}
        onChange={setGlobalFilter}
        placeholder="Buscar por serial, modelo, marca o ubicación…"
        label="Buscar equipos"
      />
      {categories.length > 0 && (
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className={FILTER_CONTROL_CLASS}
          aria-label="Filtrar por categoría"
        >
          <option value="todos">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      )}
      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className={FILTER_CONTROL_CLASS}
        aria-label="Filtrar por estado operativo"
      >
        <option value="todos">Todos los estados</option>
        <option value="operativo">Operativo</option>
        <option value="en_mantencion">En mantención</option>
        <option value="critico">Falla crítica</option>
        <option value="en_prestamo">En préstamo</option>
        <option value="baja">De baja</option>
      </select>
      <span className="font-mono text-[13px] text-zinc-500 dark:text-zinc-400 sm:ml-auto">
        {filteredData.length} {filteredData.length === 1 ? 'equipo' : 'equipos'}
      </span>
    </TableToolbar>
  );

  const pageRows = table.getRowModel().rows;

  const footer =
    table.getPageCount() > 1 ? (
      <>
        <span>
          Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Anterior
          </Button>
          <Button variant="secondary" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Siguiente
          </Button>
        </div>
      </>
    ) : undefined;

  const mobile =
    !isLoading && !isError && pageRows.length > 0 ? (
      <ul>
        {pageRows.map((row) => (
          <Fragment key={row.id}>
            <MobileRow
              title={row.original.nombre}
              meta={<span className="font-code">{equipoCode(row.original)}</span>}
              trailing={<EquipoStatusBadge equipo={row.original} />}
              onClick={() => toggleExpanded(row.original.id)}
            />
            {expandedIds.has(row.original.id) && (
              <li className="list-none overflow-x-auto bg-zinc-50 dark:bg-zinc-950/40">
                <EquipmentUnitSheets equipo={row.original} />
              </li>
            )}
          </Fragment>
        ))}
      </ul>
    ) : undefined;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader
        icon={Cpu}
        title="Fichas técnicas de equipos"
        description="Cada equipo tiene su ficha técnica: despliega un tipo de equipo para ver sus equipos y abrir cada ficha."
        actions={
          <>
            {/* Productos `equipo` con sus hojas «Productos» y «Unidades», con los filtros de la pantalla. */}
            <ExportExcelButton path="/products/export?type=equipo" params={exportParams} filenamePrefix="equipos" />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => refetch()}
              aria-label="Actualizar catálogo de equipos"
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          </>
        }
      />

      <EquipmentMetricsStrip equipos={equipos} due={due.data?.meta.total} />

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
        <EquipmentCareerList
          careers={careersPage?.data ?? []}
          equipos={equipos}
          selected={career}
          onSelect={(filter) => {
            setCareer(filter);
            table.setPageIndex(0);
          }}
          className="lg:sticky lg:top-4"
        />
        <TableFrame toolbar={toolbar} footer={footer} mobile={mobile}>
          {isError ? (
            <ErrorState className="m-4">Error al cargar los equipos. Por favor, reintenta más tarde.</ErrorState>
          ) : (
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className={TABLE_HEAD_CLASS}>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header, index) => (
                      <th
                        key={header.id}
                        className={cn(
                          TH_CLASS,
                          'select-none',
                          header.column.id === 'acciones' && 'text-right',
                          index === 1 && `${STICKY_COL_CLASS} max-md:bg-zinc-50`,
                        )}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {isLoading ? (
                  <SkeletonRows columns={columns.length} label="Cargando catálogo de equipamiento técnico…" />
                ) : pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className={`py-12 ${STATE_TEXT_CLASS}`}>
                      No se encontraron equipos que coincidan con los filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((row) => (
                    <Fragment key={row.id}>
                      <tr className={cn(ROW_CLASS, 'cursor-pointer')} onClick={() => toggleExpanded(row.original.id)}>
                        {row.getVisibleCells().map((cell, index) => (
                          <td key={cell.id} className={cn(TD_CLASS, 'align-middle', index === 1 && STICKY_COL_CLASS)}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>
                      {expandedIds.has(row.original.id) && (
                        <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/40">
                          <td colSpan={columns.length} className="p-0 pl-6">
                            <EquipmentUnitSheets equipo={row.original} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))
                )}
              </tbody>
            </table>
          )}
        </TableFrame>
      </div>

    </div>
  );
}
