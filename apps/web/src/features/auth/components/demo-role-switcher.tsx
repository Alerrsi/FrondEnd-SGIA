import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Check, ChevronUp, Loader2 } from 'lucide-react';
import { useUsers } from '@sgia/api-client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogCloseButton, DialogFooter } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Kbd } from '@/components/ui/kbd';
import { PasswordInput } from '@/components/ui/password-input';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { useAuth } from '@/features/auth/context/auth-context';
import { isTyping } from '@/layouts/use-global-shortcuts';
import { useDemoLogin } from '../hooks/use-demo-login';
import {
  accountsFromUsers,
  DEMO_ACCOUNTS,
  demoAccounts,
  rememberDemoAccounts,
  type DemoAccount,
} from '../lib/demo-accounts';

/** Tecla que abre el menú; dentro de él, 1–4 entran con las cuentas principales. */
const OPEN_KEY = 'r';

function initials(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300"
    >
      {initials(name) || '?'}
    </span>
  );
}

/**
 * Botón flotante «Cambiar rol» para presentar el sistema (docs/accesos-demo.md). Muestra quién está conectado y abre
 * un menú con las cuentas: las cuatro principales (teclas 1–4) y el resto de los usuarios activos. `R` lo abre. Lo ve
 * el administrador; la primera vez pide la clave de demostración y la recuerda solo en memoria, así las demás cuentas
 * también lo ven. Vive en `AppLayout`, así sirve con el layout de sidebar y el de header.
 */
export function DemoRoleSwitcher() {
  const { user } = useAuth();
  const { enabled, hasPassword, pendingEmail, enterAs } = useDemoLogin();
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState<DemoAccount | null>(null);
  const { register, handleSubmit, reset, formState } = useForm<{ password: string }>();
  // El administrador ve los usuarios: cada rol se resuelve a su cuenta real (p. ej. el director con su Gmail).
  const isAdmin = user?.rol === 'AD-01';
  const users = useUsers({ is_active: true, per_page: 100 }, { enabled: enabled && isAdmin });
  const fromUsers = isAdmin && users.data ? accountsFromUsers(users.data.data) : undefined;
  useEffect(() => {
    if (fromUsers) rememberDemoAccounts(fromUsers);
  }, [fromUsers]);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== OPEN_KEY || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [enabled]);

  if (!enabled || !user) return null;

  const accounts = fromUsers ?? demoAccounts();
  const main = accounts.filter((a) => a.shortcut);
  const others = accounts.filter((a) => !a.shortcut);
  const current = accounts.find((a) => a.email === user.email);

  const choose = (account: DemoAccount) => {
    if (account.email === user.email) return;
    if (hasPassword) void enterAs(account);
    else setAsking(account);
  };
  const close = () => {
    setAsking(null);
    reset();
  };
  const submit = handleSubmit(async ({ password }) => {
    if (asking && (await enterAs(asking, password))) close();
  });

  const item = (account: DemoAccount) => {
    const isCurrent = account.email === user.email;
    return (
      <DropdownMenuItem key={account.email} disabled={isCurrent} onSelect={() => choose(account)} className="gap-2.5 py-2">
        <Avatar name={account.name ?? account.label} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm text-zinc-900 dark:text-zinc-100">{account.name ?? account.label}</span>
          <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            {account.label} · {account.email}
          </span>
        </span>
        {isCurrent ? (
          <Check aria-label="Cuenta actual" className="h-3.5 w-3.5 shrink-0 text-accent" />
        ) : (
          account.shortcut && <Kbd>{account.shortcut}</Kbd>
        )}
      </DropdownMenuItem>
    );
  };

  // Quién está conectado: su nombre siempre se conoce; el rol legible, del menú (o del rol si la cuenta no está en él).
  const myName = user.nombre || current?.name || current?.label || user.email;
  const myRole = current?.label ?? DEMO_ACCOUNTS.find((a) => a.role === user.rol)?.label ?? user.rol;
  const who = `${myName}, ${myRole}`;

  return (
    <div className="fixed bottom-4 right-4 z-40 print:hidden">
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${who}: cambiar rol de demostración (tecla R)`}
            disabled={pendingEmail !== null}
            className="flex h-10 items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-1 pl-1.5 pr-3 text-left transition-colors hover:border-zinc-300 dark:hover:border-zinc-600 cursor-pointer disabled:opacity-60 pointer-coarse:h-11"
          >
            {pendingEmail ? (
              <span className="flex h-7 w-7 items-center justify-center">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-zinc-500" />
              </span>
            ) : (
              <Avatar name={myName} />
            )}
            <span className="flex flex-col leading-tight">
              <span className="max-w-52 truncate text-sm text-zinc-900 dark:text-zinc-100">
                {myName}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{myRole}</span>
            </span>
            <Kbd className="ml-1">R</Kbd>
            <ChevronUp aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          align="end"
          className="w-80 max-h-[min(70vh,32rem)] overflow-y-auto"
          onKeyDown={(e) => {
            const account = main.find((a) => String(a.shortcut) === e.key);
            if (!account) return;
            e.preventDefault();
            setOpen(false);
            choose(account);
          }}
        >
          <p className="px-2 py-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Cambiar de cuenta (demostración) · teclas 1 a 4
          </p>
          {main.map(item)}
          {others.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <p className="px-2 py-1.5 text-xs text-zinc-500 dark:text-zinc-400">Otras cuentas</p>
              {others.map(item)}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={asking !== null}
        onClose={close}
        size="sm"
        title={`Entrar como ${asking?.name ?? asking?.label ?? ''}`}
        description="Escribe la clave de las cuentas de demostración. Se recuerda solo en esta pestaña hasta que recargues o cierres sesión."
      >
        <form onSubmit={submit}>
          <label htmlFor="demo-password" className={`mb-1 block ${FIELD_LABEL_CLASS}`}>
            Clave de demostración
          </label>
          <PasswordInput
            id="demo-password"
            autoComplete="current-password"
            autoFocus
            {...register('password', { required: true })}
          />
          <DialogFooter>
            <DialogCloseButton />
            <Button type="submit" size="sm" disabled={formState.isSubmitting}>
              {formState.isSubmitting && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              Entrar
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
}
