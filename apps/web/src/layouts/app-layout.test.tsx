import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import AppLayout from './app-layout';

const mockLogout = vi.fn();

let mockUserRole = 'AD-01';
let mockUserName = 'Admin Rodrigo';

vi.mock('@/features/auth/context/auth-context', () => ({
  useOptionalAuth: () => ({ user: { rol: mockUserRole } }),
  useAuth: () => ({
    user: {
      id: 1,
      nombre: mockUserName,
      email: 'rodrigo@inacap.cl',
      rol: mockUserRole,
      activo: true,
    },
    logout: mockLogout,
    isAuthenticated: true,
  }),
}));

vi.mock('@sgia/api-client', () => ({
  usePendingLoans: () => ({ data: undefined, refetch: vi.fn() }),
  useUsers: () => ({ data: undefined }),
  useChangePassword: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useTokens: () => ({ data: [], isLoading: false, isError: false }),
  useRevokeOtherTokens: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDismissStockAlert: () => ({ mutate: vi.fn(), isPending: false }),
  useCriticalStockAlerts: () => ({
    data: {
      data: [
        {
          id: 1,
          alert_type: 'critical',
          product_id: 10,
          product_name: 'Tester Fluke',
          stock: 2,
          stock_minimo: 5,
          is_resolved: false,
        },
      ],
      meta: { total: 1 },
    },
    isLoading: false,
  }),
}));

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

describe('AppLayout Sidebar (REQ-DISEÑO)', () => {
  it('renders expanded sidebar with human-readable role "Administrador" and without technical code', () => {
    mockUserRole = 'AD-01';
    mockUserName = 'Admin Rodrigo';

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Contenido de Prueba</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Muestra el nombre legible del rol en el panel lateral (el botón «Cambiar rol» también lo muestra)
    expect(within(screen.getByRole('complementary')).getByText('Administrador')).toBeDefined();

    // NO debe mostrar el código técnico "AD-01"
    expect(screen.queryByText('AD-01')).toBeNull();

    // Contenido principal renderizado
    expect(screen.getByText('Contenido de Prueba')).toBeDefined();

    // Botón para encoger disponible
    expect(screen.getByTitle('Encoger panel lateral')).toBeDefined();
  });

  it('renders "Pañol" when user has role PAN-01 and without technical code', async () => {
    mockUserRole = 'PAN-01';
    mockUserName = 'Pañolero Juan';

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Contenido Pañol</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Muestra "Pañol"
    expect(screen.getByText('Pañol')).toBeDefined();

    // NO debe mostrar el código técnico "PAN-01"
    expect(screen.queryByText('PAN-01')).toBeNull();

    // El pañol no tiene ningún acceso al módulo Compras.
    expect(screen.queryByRole('button', { name: 'Desplegar Compras' })).toBeNull();
    expect(screen.queryByText('Compras')).toBeNull();
  });

  it('agrupa el flujo de compras de DIR-01 en el desplegable Compras', async () => {
    mockUserRole = 'DIR-01';
    mockUserName = 'Director Ana';

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Contenido Director</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Cerrado fuera del módulo: solo se ve la entrada Compras.
    expect(screen.getByRole('link', { name: 'Compras' }).getAttribute('href')).toBe('/compras');
    expect(screen.queryByText('Presupuestos')).toBeNull();

    await userEvent.setup().click(screen.getByRole('button', { name: 'Desplegar Compras' }));
    const labels = screen
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'))
      .filter((href) => href?.startsWith('/compras/'));
    expect(labels).toEqual([
      '/compras/solicitudes',
      '/compras/ordenes',
      '/compras/facturas',
      '/compras/presupuestos',
      '/compras/proveedores',
      '/compras/cotizaciones',
    ]);
  });

  it('abre el desplegable Compras solo al estar en una de sus páginas', () => {
    mockUserRole = 'DIR-01';

    render(
      <MemoryRouter initialEntries={['/compras/facturas']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/compras/facturas" element={<div>Facturas</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const factura = screen.getByRole('link', { name: 'Facturas' });
    expect(factura.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: 'Contraer Compras' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('toggles collapse and expand, maintaining option logos accessible', async () => {
    mockUserRole = 'AD-01';
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/usuarios']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/usuarios" element={<div>Vista Usuarios</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // En estado expandido, el texto "Usuarios" está visible en el menú (las migas también lo nombran)
    const mainNav = () => screen.getByRole('navigation', { name: 'Navegación principal' });
    expect(within(mainNav()).getByText('Usuarios')).toBeDefined();

    // Hacer clic en encoger
    const collapseButton = screen.getByTitle('Encoger panel lateral');
    await user.click(collapseButton);

    // Ahora está en modo encogido: el botón de expandir está disponible
    const expandButton = screen.getByTitle('Expandir panel lateral');
    expect(expandButton).toBeDefined();

    // El logo / opción para acceder a "Usuarios" sigue disponible mediante aria-label / title
    const usuariosNavLink = screen.getByRole('link', { name: 'Usuarios' });
    expect(usuariosNavLink).toBeDefined();

    // Hacer clic en expandir
    await user.click(expandButton);

    // Vuelve al modo expandido
    expect(screen.getByTitle('Encoger panel lateral')).toBeDefined();
    expect(within(mainNav()).getByText('Usuarios')).toBeDefined();
  });

  it('has a resize separator handle with cursor-col-resize and draggable properties', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Test</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const resizeHandle = screen.getByRole('separator', {
      name: 'Ajustar tamaño de panel lateral',
    });
    expect(resizeHandle).toBeDefined();
    expect(resizeHandle.getAttribute('aria-orientation')).toBe('vertical');
    expect(resizeHandle.className).toContain('cursor-col-resize');
  });

  it('abre el modal de ajustes al pulsar el botón de engranaje al costado del nombre de usuario', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Test</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Botón con forma de engranaje al costado del nombre de usuario
    const settingsButton = screen.getByRole('button', {
      name: /ajustes de usuario y apariencia/i,
    });
    expect(settingsButton).toBeDefined();

    // Modal no abierto inicialmente
    expect(screen.queryByRole('dialog')).toBeNull();

    // Pulsar botón de ajustes
    await user.click(settingsButton);

    // Modal de ajustes abierto
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByText('Ajustes del sistema')).toBeDefined();
    expect(screen.getByText('Modo de visualización')).toBeDefined();
  });

  it('abre el modal de ajustes desde el sidebar en modo encogido', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Test</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Encoger sidebar
    const collapseButton = screen.getByTitle('Encoger panel lateral');
    await user.click(collapseButton);

    // Botón de ajustes en modo encogido en IconBar 3
    const settingsButton = screen.getByRole('button', {
      name: /ajustes de usuario y apariencia/i,
    });
    await user.click(settingsButton);

    expect(screen.getByRole('dialog')).toBeDefined();
    expect(screen.getByText('Ajustes del sistema')).toBeDefined();
  });

  it('calls logout and redirects when logout button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Test</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const logoutButtons = screen.getAllByRole('button', { name: /cerrar sesión/i });
    expect(logoutButtons.length).toBeGreaterThan(0);

    await user.click(logoutButtons[0]!);
    expect(mockLogout).toHaveBeenCalled();
  });

  it('el profesor (PRO-01) ve solo su menú reducido', () => {
    mockUserRole = 'PRO-01';
    mockUserName = 'Ana Docente';

    render(
      <MemoryRouter initialEntries={['/profesor/solicitudes']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/profesor/solicitudes" element={<div>Contenido de Prueba</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /catálogo/i })).toBeDefined();
    expect(screen.getByRole('link', { name: /mis solicitudes/i })).toBeDefined();
    expect(screen.getByRole('link', { name: /mis informes/i })).toBeDefined();
    expect(screen.queryByRole('link', { name: /inventario/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /usuarios/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /compras/i })).toBeNull();
    expect(screen.getByText('Profesor')).toBeDefined();
  });

  it('el administrador no ve las entradas del profesor', () => {
    mockUserRole = 'AD-01';
    mockUserName = 'Admin Rodrigo';

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Contenido de Prueba</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByRole('link', { name: /mis solicitudes/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /catálogo(?!s)/i })).toBeNull();
  });

  it('con muchos módulos la lista expandida hace scroll y nunca tapa al usuario', () => {
    mockUserRole = 'DIR-01';
    mockUserName = 'Directora Rosa';

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Test</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' });
    const userBlock = screen.getByTestId('sidebar-user-block');

    // La lista tiene su propio scroll y puede encogerse por debajo de su contenido
    expect(nav.className).toContain('sidebar-scroll');
    expect(nav.className).toContain('min-h-0');
    expect(nav.parentElement?.className).toContain('min-h-0');
    expect(nav.parentElement?.className).toContain('flex-1');
    // Los enlaces no se aplastan: desbordan hacia el scroll
    // DIR-01 es el rol con más módulos desde que AD-01 solo administra el sistema.
    expect(nav.querySelectorAll('a').length).toBeGreaterThan(8);
    nav.querySelectorAll('a').forEach((a) => expect(a.className).toContain('shrink-0'));

    // El bloque de usuario no se encoge y está fuera del área con scroll
    expect(userBlock.className).toContain('shrink-0');
    expect(nav.contains(userBlock)).toBe(false);
    expect(userBlock.textContent).toContain('Directora Rosa');
  });

  it('en modo encogido el riel de módulos hace scroll y el bloque de usuario queda fijo', async () => {
    mockUserRole = 'AD-01';
    mockUserName = 'Admin Rodrigo';
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/auditoria']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/auditoria" element={<div>Test</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByTitle('Encoger panel lateral'));

    const rail = screen.getByRole('navigation', { name: 'Navegación principal' });
    const well = rail.parentElement!;
    const userBlock = screen.getByTestId('rail-user-block');

    // El well recorta y la .gnav interna es la que hace scroll (estilos en index.css)
    expect(rail.classList.contains('gnav')).toBe(true);
    expect(well.className).toContain('overflow-hidden');
    expect(well.className).toContain('max-h-full');
    expect(well.className).not.toContain('no-scrollbar');

    expect(userBlock.className).toContain('shrink-0');
    expect(rail.contains(userBlock)).toBe(false);
    expect(screen.getByLabelText(/usuario: admin rodrigo/i)).toBeDefined();
  });
});

describe('AppLayout: campana de alertas por rol', () => {
  const renderAs = (role: string) => {
    mockUserRole = role;
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<div>Contenido</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
  };

  it('PRO-01 no ve la campana (no puede leer /alerts)', () => {
    renderAs('PRO-01');
    expect(screen.queryByLabelText(/Centro de notificaciones/)).toBeNull();
  });

  it('DIR-01 sí la ve', () => {
    renderAs('DIR-01');
    expect(screen.getByLabelText(/Centro de notificaciones/)).toBeDefined();
  });
});
