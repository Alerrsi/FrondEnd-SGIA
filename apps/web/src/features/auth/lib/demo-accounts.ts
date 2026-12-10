import type { Usuario } from '@sgia/types';

import { isWebRole, type WebRoleCode } from '../types/roles';

/** Cuenta sembrada por `DemoSeeder` del backend, una por rol (docs/accesos-demo.md). */
export interface DemoAccount {
  role: WebRoleCode;
  email: string;
  /** Rol legible (Administrador, Director, Pañolero, Docente). */
  label: string;
  /** Nombre de la persona, cuando se conoce (lista de usuarios del administrador). */
  name?: string;
  /** Tecla 1–4 dentro del menú «Cambiar rol» (solo las cuentas principales). */
  shortcut?: number;
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { role: 'AD-01', email: 'admin@sgia.cl', label: 'Administrador', shortcut: 1 },
  { role: 'DIR-01', email: 'davidrubilar0106@gmail.com', label: 'Director', shortcut: 2 },
  { role: 'PAN-01', email: 'panol@sgia.cl', label: 'Pañolero', shortcut: 3 },
  { role: 'PRO-01', email: 'alerrsi2005@gmail.com', label: 'Docente', shortcut: 4 },
];

const ROLE_ORDER = DEMO_ACCOUNTS.map((a) => a.role);
const ROLE_LABEL = Object.fromEntries(DEMO_ACCOUNTS.map((a) => [a.role, a.label])) as Record<WebRoleCode, string>;

// Cuentas vistas por el administrador en esta pestaña (memoria): así el cambio sigue funcionando desde otros roles.
let knownAccounts: readonly DemoAccount[] | undefined;

/**
 * Las cuatro cuentas principales (por rol, la activa más antigua: la sembrada primero, aunque se le haya cambiado el
 * correo; en el sitio de la defensa el director usa su Gmail) y, después, el resto de las cuentas web por rol y nombre.
 */
export function accountsFromUsers(users: readonly Pick<Usuario, 'id' | 'email' | 'rol' | 'nombre'>[]): DemoAccount[] {
  const main = DEMO_ACCOUNTS.map((account) => {
    const oldest = users.filter((u) => u.rol === account.role).sort((a, b) => a.id - b.id)[0];
    return oldest ? { ...account, email: oldest.email, name: oldest.nombre } : account;
  });
  const taken = new Set(main.map((a) => a.email));
  const others = users
    .flatMap((u) => (isWebRole(u.rol) && !taken.has(u.email) ? [{ ...u, rol: u.rol }] : []))
    .sort((a, b) => ROLE_ORDER.indexOf(a.rol) - ROLE_ORDER.indexOf(b.rol) || a.nombre.localeCompare(b.nombre))
    .map((u): DemoAccount => ({ role: u.rol, email: u.email, label: ROLE_LABEL[u.rol], name: u.nombre }));
  return [...main, ...others];
}

export function demoAccounts(): readonly DemoAccount[] {
  return knownAccounts ?? DEMO_ACCOUNTS;
}

export function rememberDemoAccounts(accounts: readonly DemoAccount[] | undefined): void {
  knownAccounts = accounts;
}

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
