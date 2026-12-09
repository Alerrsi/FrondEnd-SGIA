import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';

import { useAuth } from '../context/auth-context';
import { useLoginSplash } from '../hooks/use-login-splash';
import { getRoleDefaultPath, type WebRoleCode } from '../types/roles';
import { ForbiddenPage } from './forbidden-page';
import { SgiaLogoLoader } from './sgia-logo-loader';

export function LoadingScreen({ message = 'Verificando sesión…' }: { message?: string }) {
  return (
    <SgiaLogoLoader>
      <p role="status" className="text-xs font-mono-tabular text-text-muted">
        {message}
      </p>
    </SgiaLogoLoader>
  );
}

export function RequireAuth({ children }: { children?: ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const splash = useLoginSplash();

  if (isLoading || splash) {
    return <LoadingScreen message={splash ? 'Iniciando sesión…' : undefined} />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export function RequireRole({
  allowedRoles,
  children,
}: {
  allowedRoles: WebRoleCode[];
  children?: ReactNode;
}) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.rol as WebRoleCode)) {
    return <ForbiddenPage />;
  }

  return children ? <>{children}</> : <Outlet />;
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const splash = useLoginSplash();

  if (isLoading || splash) {
    return <LoadingScreen message={splash ? 'Iniciando sesión…' : undefined} />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={getRoleDefaultPath(user.rol)} replace />;
  }

  return <>{children}</>;
}
