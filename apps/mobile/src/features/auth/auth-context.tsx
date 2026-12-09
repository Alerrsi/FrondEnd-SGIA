import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  authKeys,
  configureApiClient,
  login as apiLogin,
  logout as apiLogout,
  useCurrentUser,
} from '@sgia/api-client';
import type { Usuario } from '@sgia/types';
import { useQueryClient } from '@tanstack/react-query';

import { tokenStorage } from '@/config/api';
import { isMobileRole } from '@/features/auth/mobile-roles';
import { startLoginSplash } from '@/features/auth/use-login-splash';
import { unregisterPushDevice } from '@/features/notifications/push';

interface AuthContextValue {
  user: Usuario | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<Usuario>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  // undefined = leyendo SecureStore (restauración de sesión)
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    Promise.resolve(tokenStorage.getToken()).then(setToken, () => setToken(null));
  }, []);

  const { data: currentUser, isLoading: isUserLoading, isError } = useCurrentUser({
    enabled: Boolean(token),
  });

  const clearSession = useCallback(async () => {
    await tokenStorage.clearToken();
    setToken(null);
    qc.clear();
  }, [qc]);

  useEffect(() => {
    configureApiClient({ tokenStorage, onUnauthorized: () => void clearSession() });
  }, [clearSession]);

  const user = token && currentUser && isMobileRole(currentUser.rol) ? currentUser : null;

  // Token restaurado inválido, o de un rol sin acceso a la app
  useEffect(() => {
    if (token && (isError || (currentUser && !isMobileRole(currentUser.rol)))) {
      void Promise.resolve(tokenStorage.clearToken()).then(() => {
        setToken(null);
        qc.clear();
      });
    }
  }, [token, isError, currentUser, qc]);

  const login = useCallback(
    async (email: string, password: string) => {
      const usuario = await apiLogin({ email, password, device_name: 'mobile' }, tokenStorage);
      if (!isMobileRole(usuario.rol)) {
        await apiLogout(tokenStorage).catch(() => undefined);
        throw new Error('Acceso restringido: la app móvil es para docentes y dirección de carrera.');
      }
      qc.setQueryData(authKeys.currentUser, usuario);
      const saved = await tokenStorage.getToken();
      startLoginSplash(); // el logo animado se ve mientras se entra, antes de mostrar Inicio
      setToken(saved);
      return usuario;
    },
    [qc],
  );

  const logout = useCallback(async () => {
    try {
      // Antes de revocar el token: el dispositivo deja de recibir avisos de esta cuenta.
      await unregisterPushDevice().catch(() => undefined);
      await apiLogout(tokenStorage);
    } finally {
      setToken(null);
      qc.clear();
    }
  }, [qc]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading: token === undefined || (Boolean(token) && isUserLoading),
      login,
      logout,
    }),
    [user, token, isUserLoading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  return context;
}
