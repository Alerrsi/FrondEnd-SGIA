import { useCareers, useCategories, useCreateCareer, useSaveCategory, useUpdateCareer } from '@sgia/api-client';
import { Library } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { FILTER_CONTROL_CLASS } from '@/components/ui/form-control';
import { PageHeader } from '@/components/ui/page-header';
import { SettingsCard } from '@/features/administracion/components/settings-card';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';

interface Entry {
  id: number;
  name: string;
  is_active?: boolean;
}

interface CatalogProps {
  title: string;
  hint: string;
  entries: Entry[];
  isError: boolean;
  onCreate: (name: string) => Promise<unknown>;
  onUpdate: (id: number, change: { name?: string; is_active?: boolean }) => Promise<unknown>;
}

/** Lista con alta, cambio de nombre, baja lógica y reactivación. */
function Catalog({ title, hint, entries, isError, onCreate, onUpdate }: CatalogProps) {
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<Entry | null>(null);

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      toast.success(done);
      return true;
    } catch (error) {
      toast.error(apiErrorToMessage(error));
      return false;
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;
    const ok = await run(() => (editing ? onUpdate(editing.id, { name: value }) : onCreate(value)), 'Guardado.');
    if (ok) {
      setName('');
      setEditing(null);
    }
  };

  return (
    <section className="min-w-0 rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-[13px] text-zinc-500 dark:text-zinc-400">{hint}</p>
      </header>
      <form onSubmit={submit} className="flex flex-wrap gap-2 px-4 py-3">
        <input
          aria-label={editing ? `Nuevo nombre de ${editing.name}` : `Nombre para agregar en ${title}`}
          className={`${FILTER_CONTROL_CLASS} min-w-0 flex-1`}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" size="sm">{editing ? 'Guardar' : 'Agregar'}</Button>
        {editing && (
          <Button type="button" size="sm" variant="ghost" onClick={() => { setEditing(null); setName(''); }}>
            Cancelar
          </Button>
        )}
      </form>
      {isError && <p className="px-4 pb-3 text-[13px] text-danger">No se pudo cargar la lista.</p>}
      <ul className="divide-y divide-zinc-200 border-t border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {entries.map((entry) => {
          const active = entry.is_active !== false;
          return (
            <li key={entry.id} className="flex flex-wrap items-center gap-2 px-4 py-2 text-[13px]">
              <span className={`min-w-0 flex-1 ${active ? '' : 'text-zinc-500 line-through'}`}>{entry.name}</span>
              {!active && <span className="text-xs text-zinc-500">De baja</span>}
              <Button size="sm" variant="ghost" aria-label={`Editar ${entry.name}`} onClick={() => { setEditing(entry); setName(entry.name); }}>
                Editar
              </Button>
              <Button
                size="sm"
                variant="secondary"
                aria-label={`${active ? 'Desactivar' : 'Reactivar'} ${entry.name}`}
                onClick={() => void run(() => onUpdate(entry.id, { is_active: !active }), active ? 'Desactivada.' : 'Reactivada.')}
              >
                {active ? 'Desactivar' : 'Reactivar'}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const list = <T,>(data: T[] | { data: T[] } | undefined): T[] => (Array.isArray(data) ? data : (data?.data ?? []));

export default function CatalogosPage() {
  const careers = useCareers({ include_inactive: true, per_page: 100 });
  const categories = useCategories({ include_inactive: true, per_page: 100 });
  const createCareer = useCreateCareer();
  const updateCareer = useUpdateCareer();
  const saveCategory = useSaveCategory();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader icon={Library} title="Catálogos" description="Carreras, categorías y parámetros. Lo que tiene historial se da de baja, no se elimina." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Catalog
          title="Carreras"
          hint="Las nuevas quedan como nivel técnico y sin sigla: sin sigla no generan códigos."
          entries={list<Entry>(careers.data)}
          isError={careers.isError}
          onCreate={(name) => createCareer.mutateAsync({ name, level: 'tecnico' })}
          onUpdate={(id, payload) => updateCareer.mutateAsync({ id, payload })}
        />
        <Catalog
          title="Categorías"
          hint="Las dadas de baja no se ofrecen al crear productos."
          entries={list<Entry>(categories.data)}
          isError={categories.isError}
          onCreate={(name) => saveCategory.mutateAsync({ payload: { name } })}
          onUpdate={(id, payload) => saveCategory.mutateAsync({ id, payload })}
        />
      </div>
      <SettingsCard />
    </div>
  );
}
