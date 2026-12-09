import { useUsers } from '@sgia/api-client';
import { ROLE_LABELS, type Storeroom } from '@sgia/types';

import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/error-state';
import { SkeletonList } from '@/components/ui/skeleton-list';

/** Usuarios asignados a un pañol (`GET /api/users?storeroom_id=`). */
export function StoreroomUsersDialog({ storeroom, onClose }: { storeroom: Storeroom | null; onClose: () => void }) {
  const { data, isLoading, isError } = useUsers(
    { storeroom_id: storeroom?.id, per_page: 100 },
    { enabled: storeroom !== null },
  );
  const users = data?.data ?? [];

  return (
    <Dialog
      open={storeroom !== null}
      onClose={onClose}
      size="sm"
      title={`Usuarios de ${storeroom?.name ?? ''}`}
      description="Cuentas asignadas a este pañol."
    >
      {isLoading ? (
        <SkeletonList label="Cargando usuarios…" rows={3} columns={1} />
      ) : isError ? (
        <ErrorState>No se pudieron cargar los usuarios.</ErrorState>
      ) : users.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Este pañol no tiene usuarios asignados.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {users.map((u) => (
            <li key={u.id} className="flex items-baseline justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {u.nombre}
                  {u.activo === false && <span className="ml-2 text-xs font-normal text-zinc-500">Inactivo</span>}
                </p>
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{u.email}</p>
              </div>
              <span className="shrink-0 text-xs text-zinc-600 dark:text-zinc-400">{ROLE_LABELS[u.rol] ?? u.rol}</span>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
