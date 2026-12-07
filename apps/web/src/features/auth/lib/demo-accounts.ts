import type { WebRoleCode } from '../types/roles';

/** Cuenta sembrada por `DemoSeeder` del backend, una por rol (docs/accesos-demo.md). */
export interface DemoAccount {
  role: WebRoleCode;
  email: string;
  label: string;
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { role: 'AD-01', email: 'admin@sgia.cl', label: 'Administrador' },
  { role: 'DIR-01', email: 'director@sgia.cl', label: 'Director' },
  { role: 'PAN-01', email: 'panol@sgia.cl', label: 'Pañolero' },
  { role: 'PRO-01', email: 'docente@sgia.cl', label: 'Docente' },
];

// Clave escrita en esta pestaña: solo en memoria (nunca en el JS publicado ni en storage), se pierde al recargar.
let typedPassword: string | undefined;

/**
 * Clave de las cuentas de demostración, o `undefined` si todavía no se conoce. En `vite dev` sale de
 * `VITE_DEV_QUICK_LOGIN_PASSWORD`; en un build, el administrador la escribe la primera vez que cambia de cuenta.
 */
export function demoLoginPassword(): string | undefined {
  return typedPassword ?? ((import.meta.env.DEV && import.meta.env.VITE_DEV_QUICK_LOGIN_PASSWORD) || undefined);
}

export function rememberDemoPassword(password: string | undefined): void {
  typedPassword = password || undefined;
}
