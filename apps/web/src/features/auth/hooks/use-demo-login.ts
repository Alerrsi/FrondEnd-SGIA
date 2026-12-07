import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/context/auth-context';
import { apiErrorToMessage } from '@/lib/api-error';
import { toast } from '@/lib/toast';
import { demoLoginPassword, rememberDemoPassword, type DemoAccount } from '../lib/demo-accounts';
import { getRoleDefaultPath } from '../types/roles';

export interface DemoLogin {
  /** Se muestra al administrador, o a cualquier cuenta una vez que esta pestaña conoce la clave de demostración. */
  enabled: boolean;
  /** `false` hasta escribir la clave (en `vite dev` viene de `VITE_DEV_QUICK_LOGIN_PASSWORD`). */
  hasPassword: boolean;
  /** Correo de la cuenta con la que se está entrando, mientras dura la petición. */
  pendingEmail: string | null;
  /** Cambia a la cuenta con la clave dada o la recordada; `true` si entró. */
  enterAs: (account: DemoAccount, password?: string) => Promise<boolean>;
}

/** Cambia de cuenta de demostración dentro de la app, sin pasar por el login (docs/accesos-demo.md). */
export function useDemoLogin(): DemoLogin {
  const { user, switchAccount } = useAuth();
  const navigate = useNavigate();
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const known = demoLoginPassword();

  const enterAs = useCallback(
    async (account: DemoAccount, typed?: string) => {
      const password = typed ?? demoLoginPassword();
      if (!password) return false;
      setPendingEmail(account.email);
      try {
        const usuario = await switchAccount({ email: account.email, password, device_name: 'web' });
        rememberDemoPassword(password);
        toast.success(`Entraste como ${account.label}`);
        navigate(getRoleDefaultPath(usuario.rol), { replace: true });
        return true;
      } catch (error) {
        toast.error(apiErrorToMessage(error));
        return false;
      } finally {
        setPendingEmail(null);
      }
    },
    [switchAccount, navigate],
  );

  return {
    enabled: Boolean(user) && (user?.rol === 'AD-01' || Boolean(known)),
    hasPassword: Boolean(known),
    pendingEmail,
    enterAs,
  };
}
