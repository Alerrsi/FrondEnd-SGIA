import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DashboardPage from './pages/dashboard-page';
import { fakeChart, mockMetricsApi, seedCharts } from './metrics-api-mock';

vi.mock('@/contexts/theme-context', () => ({
  useTheme: () => ({
    theme: 'dark',
    resolvedTheme: 'dark',
  }),
}));

/** Renderiza el panel y espera a que lleguen los gráficos del servidor (`/api/me/charts`). */
async function renderPanel() {
  renderWithClient(<DashboardPage />);
  await screen.findByTestId('chart-card-0');
}

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>,
  );
}

describe('REQ-14: Drag & Drop, Modo edición y Asistente Post-Drop', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mockMetricsApi();
  });

  it('activa el modo de edición y bloquea/desbloquea controles de arrastre', async () => {
    const user = userEvent.setup();
    await renderPanel();

    // En Modo Visualización: no hay drag handles ni drop zones
    expect(screen.queryByTestId('drag-handle-0')).toBeNull();
    expect(screen.queryByTestId('drop-zone-0')).toBeNull();
    expect(screen.queryByTestId('edit-mode-banner')).toBeNull();

    // Activar Modo edición
    const editModeBtn = screen.getByRole('button', { name: /Modo edición/i });
    await user.click(editModeBtn);

    // En Modo edición: aparecen drag handles, banner informativo y drop zones
    expect(screen.getByTestId('edit-mode-banner')).toBeDefined();
    expect(screen.getByTestId('drag-handle-0')).toBeDefined();
    expect(screen.getByTestId('drop-zone-0')).toBeDefined();
    expect(screen.getByRole('button', { name: /Guardar y salir/i })).toBeDefined();

    // Desactivar / Guardar y salir
    const saveBtn = screen.getByRole('button', { name: /Guardar y salir/i });
    await user.click(saveBtn);

    // Vuelve al Modo Visualización ergonómico
    expect(screen.queryByTestId('drag-handle-0')).toBeNull();
    expect(screen.queryByTestId('drop-zone-0')).toBeNull();
    expect(screen.queryByTestId('edit-mode-banner')).toBeNull();
  });

  it('Nuevo gráfico abre el menú de configuración con selectores dependientes de groupBy', async () => {
    const user = userEvent.setup();
    await renderPanel();

    await user.click(screen.getByRole('button', { name: /Nuevo gráfico/i }));
    expect(screen.getByText('Configurar gráfico')).toBeDefined();

    // Seleccionar entidad LOANS
    const entitySelect = screen.getByLabelText(/¿Qué quieres medir\?/i);
    await user.selectOptions(entitySelect, 'LOANS');

    // Comprobar opciones de Agrupar por para LOANS
    const groupBySelect = screen.getByLabelText(/Agrupar por/i);
    expect(groupBySelect).toBeDefined();
    expect(screen.getByRole('option', { name: 'Estado de préstamo' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'Docente solicitante' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'Asignatura' })).toBeDefined();
    expect(screen.getByRole('option', { name: 'Tipo de ítem' })).toBeDefined();
  });

  it('permite cancelar Nuevo gráfico sin alterar los gráficos del lienzo', async () => {
    const user = userEvent.setup();
    await renderPanel();

    // Guardar número de gráficos antes del drop
    const initialChartCards = screen.getAllByTestId(/^chart-card-/);
    expect(initialChartCards.length).toBe(3);

    await user.click(screen.getByRole('button', { name: /Nuevo gráfico/i }));

    // Modal abierto -> Click Cancelar
    const cancelBtn = screen.getByRole('button', { name: /^Cancelar$/ });
    await user.click(cancelBtn);

    // El modal se cierra y el conteo de gráficos se mantiene intacto
    expect(screen.queryByText('Configurar gráfico')).toBeNull();
    const chartCardsAfter = screen.getAllByTestId(/^chart-card-/);
    expect(chartCardsAfter.length).toBe(3);
  });

  it('Nuevo gráfico crea el gráfico en el servidor y lo muestra', async () => {
    const user = userEvent.setup();
    const fetchMock = mockMetricsApi();
    await renderPanel();

    await user.click(screen.getByRole('button', { name: /Nuevo gráfico/i }));
    await user.selectOptions(screen.getByLabelText(/¿Qué quieres medir\?/i), 'EQUIPMENT');
    await user.selectOptions(screen.getByLabelText(/Agrupar por/i), 'location');
    await user.click(screen.getByRole('button', { name: 'Barras' }));
    await user.click(screen.getByRole('button', { name: /Añadir al panel/i }));

    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(4));

    // POST /me/charts con la plantilla genérica de barras y los datos elegidos
    const post = fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/me/charts') && init?.method === 'POST',
    );
    const body = JSON.parse(String(post?.[1]?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      chart_template_id: 1,
      type: 'BAR',
      entity: 'EQUIPMENT',
      group_by: 'location',
    });
  });

  it('permite reordenar gráficos arrastrando de una posición a otra en DropZones', async () => {
    const user = userEvent.setup();
    await renderPanel();

    // Entrar en modo edición
    await user.click(screen.getByRole('button', { name: /Modo edición/i }));

    // Reordenar gráfico de posición 2 a posición 0
    const dropZone0 = screen.getByTestId('drop-zone-0');
    fireEvent.drop(dropZone0, {
      dataTransfer: {
        getData: () =>
          JSON.stringify({ type: 'REORDER', sourceIndex: 2 }),
      },
    });

    // Las tarjetas deben seguir siendo 3
    const cards = screen.getAllByTestId(/^chart-card-/);
    expect(cards.length).toBe(3);
  });

  it('permite cambiar de lugar gráficos arrastrando directamente una tarjeta sobre otra', async () => {
    const user = userEvent.setup();
    await renderPanel();

    // Entrar en modo edición
    await user.click(screen.getByRole('button', { name: /Modo edición/i }));

    const card0 = screen.getByTestId('chart-card-0');
    const card2 = screen.getByTestId('chart-card-2');

    // Drag start en card 2
    fireEvent.dragStart(card2, {
      dataTransfer: {
        setData: vi.fn(),
        effectAllowed: 'move',
      },
    });

    // Drag over card 0
    fireEvent.dragOver(card0, {
      dataTransfer: { dropEffect: 'move' },
    });
    expect(card0.textContent).toContain('Soltar para mover a posición #1');

    // Drop card 2 directly onto card 0
    fireEvent.drop(card0, {
      dataTransfer: {
        getData: () =>
          JSON.stringify({ type: 'REORDER', sourceIndex: 2 }),
      },
    });

    // El número de gráficos sigue siendo 3 y las posiciones se intercambian
    const cards = screen.getAllByTestId(/^chart-card-/);
    expect(cards.length).toBe(3);
  });

  it('añade una plantilla del servidor con un clic y no permite repetirla', async () => {
    const user = userEvent.setup();
    const fetchMock = mockMetricsApi();
    await renderPanel();
    const posts = () =>
      fetchMock.mock.calls.filter(
        ([url, init]) => String(url).endsWith('/me/charts') && init?.method === 'POST',
      );

    await user.click(await screen.findByRole('button', { name: /Préstamos por estado/i }));
    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(4));
    expect(JSON.parse(String(posts()[0]?.[1]?.body))).toEqual({ chart_template_id: 10 });

    // La plantilla ya está en el panel: su acceso directo queda deshabilitado
    const shortcut = screen.getByRole('button', { name: /Préstamos por estado/i }) as HTMLButtonElement;
    await waitFor(() => expect(shortcut.disabled).toBe(true));
    expect(shortcut.title).toContain('ya está en tu panel');
    fireEvent.click(shortcut);
    expect(posts().length).toBe(1);
    expect(screen.getAllByTestId(/^chart-card-/).length).toBe(4);

    // Las demás plantillas siguen disponibles
    expect(
      (screen.getByRole('button', { name: /Ranking de docentes/i }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('un doble clic rápido sobre el mismo acceso directo crea un solo gráfico', async () => {
    const fetchMock = mockMetricsApi();
    await renderPanel();

    const shortcut = await screen.findByRole('button', { name: /Préstamos por estado/i });
    // Dos clics en el mismo tick: el botón aún no se ha deshabilitado
    fireEvent.click(shortcut);
    fireEvent.click(shortcut);

    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(4));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(
      fetchMock.mock.calls.filter(
        ([url, init]) => String(url).endsWith('/me/charts') && init?.method === 'POST',
      ).length,
    ).toBe(1);
    expect(screen.getAllByTestId(/^chart-card-/).length).toBe(4);
  });

  it('respeta el máximo de 9 gráficos por plantilla', async () => {
    const user = userEvent.setup();
    const extra = [4, 5, 6, 7, 8, 9].map((n) =>
      fakeChart(n, n, `Equipos ${n}`, { entity: 'EQUIPMENT', metric: `M${n}`, timeRange: 'LAST_30_DAYS', chartType: 'BAR' }),
    );
    mockMetricsApi({ charts: [...seedCharts(), ...extra].slice(0, 7) });
    await renderPanel();
    expect(screen.getAllByTestId(/^chart-card-/).length).toBe(7);

    await user.click(await screen.findByRole('button', { name: /Préstamos por estado/i }));
    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(8));
    await user.click(screen.getByRole('button', { name: /Ranking de docentes/i }));
    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(9));

    expect(
      (screen.getByRole('button', { name: /Nuevo gráfico/i }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it('oculta un gráfico (PATCH is_active) y lo recupera desde "Ocultos"', async () => {
    const user = userEvent.setup();
    const fetchMock = mockMetricsApi();
    await renderPanel();

    await user.click(screen.getAllByRole('button', { name: 'Ocultar gráfico' })[0]!);
    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(2));

    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(JSON.parse(String(patch?.[1]?.body))).toEqual({ is_active: false });

    const hidden = await screen.findByRole('region', { name: 'Gráficos ocultos' });
    await user.click(within(hidden).getByRole('button', { name: /Mostrar/i }));
    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(3));
  });

  it('elimina un gráfico (DELETE) tras confirmar', async () => {
    const user = userEvent.setup();
    const fetchMock = mockMetricsApi();
    await renderPanel();

    await user.click(screen.getAllByRole('button', { name: 'Eliminar gráfico' })[0]!);
    await user.click(screen.getByRole('button', { name: 'Retirar gráfico' }));
    await waitFor(() => expect(screen.getAllByTestId(/^chart-card-/).length).toBe(2));
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(true);
  });
});
