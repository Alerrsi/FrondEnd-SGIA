import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AuthProvider } from '../context/auth-context';
import { DemoRoleSwitcher } from './demo-role-switcher';
import { rememberDemoPassword } from '../lib/demo-accounts';

const accounts = {
  'admin@sgia.cl': { id: 1, name: 'Admin', email: 'admin@sgia.cl', role: 'AD-01', is_active: true },
  // En la defensa el director usa su Gmail: «Cambiar rol» lo encuentra por rol (la cuenta más antigua), no por correo.
  'dir.demo@ejemplo.cl': { id: 2, name: 'Director', email: 'dir.demo@ejemplo.cl', role: 'DIR-01', is_active: true },
  'director2@sgia.cl': { id: 9, name: 'Directora 2', email: 'director2@sgia.cl', role: 'DIR-01', is_active: true },
  'panol@sgia.cl': { id: 3, name: 'Pañolero', email: 'panol@sgia.cl', role: 'PAN-01', is_active: true },
};
type Email = keyof typeof accounts;

/** API simulada: /me devuelve la cuenta vigente; /login entra solo con `clave-demo`. */
function mockApi(start: Email) {
  let current = accounts[start];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const path = String(url);
    if (path.endsWith('/logout')) return new Response(null, { status: 204 });
    if (path.endsWith('/login')) {
      const body = JSON.parse(String(init?.body)) as { email: Email; password: string };
      if (body.password !== 'clave-demo') {
        return new Response(JSON.stringify({ message: 'Credenciales inválidas.' }), { status: 401 });
      }
      current = accounts[body.email];
      return new Response(JSON.stringify({ token: `tok-${current.id}`, user: current }), { status: 200 });
    }
    if (path.includes('/users')) return new Response(JSON.stringify({ data: Object.values(accounts) }), { status: 200 });
    return new Response(JSON.stringify({ data: current }), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderSwitcher(path = '/inventario') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/" element={<div>Pantalla inicio</div>} />
            <Route path="/inventario" element={<div>Pantalla inventario</div>} />
          </Routes>
          <DemoRoleSwitcher />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('DemoRoleSwitcher', () => {
  afterEach(() => {
    rememberDemoPassword(undefined);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('no aparece para otras cuentas mientras no se conozca la clave', async () => {
    vi.stubEnv('DEV', false);
    localStorage.setItem('sgia_token', 'tok-3');
    mockApi('panol@sgia.cl');
    renderSwitcher();
    await screen.findByText('Pantalla inventario');
    expect(screen.queryByRole('button', { name: /cambiar rol/i })).toBeNull();
  });

  it('el administrador escribe la clave una vez y después cambia de cuenta sin pedirla', async () => {
    vi.stubEnv('DEV', false);
    localStorage.setItem('sgia_token', 'tok-1');
    const fetchMock = mockApi('admin@sgia.cl');
    renderSwitcher();
    const user = userEvent.setup();

    const trigger = await screen.findByRole('button', { name: /cambiar rol/i });
    expect(trigger.textContent).toContain('Administrador');
    await user.click(trigger);
    expect(screen.getByText('Otras cuentas')).toBeDefined();
    expect(screen.getByRole('menuitem', { name: /Directora 2/ })).toBeDefined();
    await user.click(screen.getByRole('menuitem', { name: /dir\.demo@ejemplo\.cl/ }));

    // Clave equivocada: sigue en el diálogo y no se recuerda.
    await user.type(await screen.findByLabelText('Clave de demostración'), 'otra');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByLabelText('Clave de demostración')).toBeDefined();

    await user.clear(screen.getByLabelText('Clave de demostración'));
    await user.type(screen.getByLabelText('Clave de demostración'), 'clave-demo');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('Pantalla inicio')).toBeDefined();
    expect(localStorage.getItem('sgia_token')).toBe('tok-2');

    // Ya como Director, el botón sigue y no vuelve a pedir la clave.
    const again = await screen.findByRole('button', { name: /Director: cambiar rol/i });
    await user.click(again);
    await user.click(screen.getByRole('menuitem', { name: /Pañolero/ }));
    expect(await screen.findByRole('button', { name: /Pañolero: cambiar rol/i })).toBeDefined();
    expect(screen.queryByLabelText('Clave de demostración')).toBeNull();
    expect(localStorage.getItem('sgia_token')).toBe('tok-3');

    const logins = fetchMock.mock.calls.filter(([u]) => String(u).endsWith('/login'));
    expect(logins).toHaveLength(3);
    expect(JSON.parse(String(logins[1]![1]!.body)).email).toBe('dir.demo@ejemplo.cl');
  });

  it('con la clave ya escrita, R abre el menú y una tecla 1–4 entra con esa cuenta', async () => {
    vi.stubEnv('DEV', false);
    rememberDemoPassword('clave-demo');
    localStorage.setItem('sgia_token', 'tok-1');
    mockApi('admin@sgia.cl');
    renderSwitcher();
    const user = userEvent.setup();
    await screen.findByRole('button', { name: /Admin, Administrador: cambiar rol/i });

    await user.keyboard('r');
    expect(await screen.findByText('Cambiar de cuenta (demostración) · teclas 1 a 4')).toBeDefined();
    await user.keyboard('3');

    expect(await screen.findByRole('button', { name: /Pañolero: cambiar rol/i })).toBeDefined();
    expect(localStorage.getItem('sgia_token')).toBe('tok-3');
  });
});
