import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Check, ChevronUp, Loader2, Users } from 'lucide-react';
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
import { PasswordInput } from '@/components/ui/password-input';
import { FIELD_LABEL_CLASS } from '@/components/ui/typography';
import { useAuth } from '@/features/auth/context/auth-context';
import { useDemoLogin } from '../hooks/use-demo-login';
import { accountsFromUsers, demoAccounts, rememberDemoAccounts, type DemoAccount } from '../lib/demo-accounts';

/**
 * Botón flotante «Cambiar rol» para presentar el sistema (docs/accesos-demo.md). Lo ve el administrador; la
 * primera vez pide la clave de demostración y la recuerda solo en memoria, así las demás cuentas también lo ven.
 * Vive en `AppLayout`, así sirve con el layout de sidebar y el de header.
 */
export function DemoRoleSwitcher() {
  const { user } = useAuth();
  const { enabled, hasPassword, pendingEmail, enterAs } = useDemoLogin();
  const [asking, setAsking] = useState<DemoAccount | null>(null);
  const { register, handleSubmit, reset, formState } = useForm<{ password: string }>();
  // El administrador ve los usuarios: cada rol se resuelve a su cuenta real (p. ej. el director con su Gmail).
  const isAdmin = user?.rol === 'AD-01';
  const users = useUsers({ is_active: true, per_page: 100 }, { enabled: enabled && isAdmin });
  const fromUsers = isAdmin && users.data ? accountsFromUsers(users.data.data) : undefined;
  useEffect(() => {
    if (fromUsers) rememberDemoAccounts(fromUsers);
  }, [fromUsers]);

  if (!enabled || !user) return null;

  const accounts = fromUsers ?? demoAccounts();
  const current = accounts.find((a) => a.email === user.email);
  const choose = (account: DemoAccount) => {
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

  return (
    <div className="fixed bottom-4 right-4 z-40 print:hidden">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${current ? current.label : 'Cambiar rol'}: cambiar rol de demostración`}
            disabled={pendingEmail !== null}
            className="flex h-9 items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white/95 dark:bg-zinc-900/95 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-300 shadow-[0_4px_16px_rgb(0_0_0/0.08)] backdrop-blur transition-colors hover:border-zinc-300 dark:hover:border-zinc-600 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer disabled:opacity-60 pointer-coarse:h-11"
          >
            {pendingEmail ? (
              <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Users aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
            )}
            <span>{current ? current.label : 'Cambiar rol'}</span>
            <ChevronUp aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" className="w-60">
          <p className="px-2 py-1.5 text-xs text-zinc-500 dark:text-zinc-400">Entrar como (demostración)</p>
          <DropdownMenuSeparator />
          {accounts.map((account) => {
            const isCurrent = account.email === user.email;
            return (
              <DropdownMenuItem key={account.email} disabled={isCurrent} onSelect={() => choose(account)}>
                <span className="flex-1">{account.label}</span>
                <span className="font-mono text-xs text-zinc-400">{account.role}</span>
                {isCurrent && <Check aria-label="Rol actual" className="h-3.5 w-3.5 text-accent" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={asking !== null}
        onClose={close}
        size="sm"
        title={`Entrar como ${asking?.label ?? ''}`}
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
