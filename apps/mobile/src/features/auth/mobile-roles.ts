/** Roles con acceso a la app: el docente (PRO-01) y, solo para fotografiar facturas, DIR-01. */
export function isMobileRole(role: string | undefined): boolean {
  return role === 'PRO-01' || role === 'DIR-01';
}
