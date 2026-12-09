    2. **Fila Inferior:** Separador sutil (`border-t pt-2`) con la etiqueta de texto `"Tema Claro / Oscuro"` a la izquierda y el componente `Toggle` (`Moon`/`Sun`) a la derecha, garantizando separación total y cero solapamiento incluso en `180px`.
- **Verificación:**
  - `pnpm --filter @sgia/web test`: 26 archivos pasados, 125 tests aprobados.
  - `pnpm typecheck`: 5/5 paquetes aprobados sin errores de TypeScript.

---

## FIX-002: Incorporación de Ajustes de Usuario, Modal de Paletas de Color y Prevención de Solapamiento

- **Fecha:** 2026-10-10
- **Módulo:** Configuración de Usuario / Paleta de Colores (`apps/web`) — [REQ-CONFIG](TASKS/REQ-CONFIG.md)
- **Archivos Modificados / Creados:**
  - [`apps/web/src/components/settings/settings-modal.tsx`](apps/web/src/components/settings/settings-modal.tsx)
  - [`apps/web/src/components/settings/settings-modal.test.tsx`](apps/web/src/components/settings/settings-modal.test.tsx)
  - [`apps/web/src/contexts/theme-context.tsx`](apps/web/src/contexts/theme-context.tsx)
  - [`apps/web/src/contexts/theme-context.test.tsx`](apps/web/src/contexts/theme-context.test.tsx)
  - [`apps/web/src/layouts/app-layout.tsx`](apps/web/src/layouts/app-layout.tsx)
  - [`apps/web/src/layouts/app-layout.test.tsx`](apps/web/src/layouts/app-layout.test.tsx)
  - [`apps/web/src/index.css`](apps/web/src/index.css)
  - [`TASKS/REQ-CONFIG.md`](TASKS/REQ-CONFIG.md)
- **Requerimientos Implementados:**
  1. **Botón de Ajustes en el Sidebar:** Se añadió botón con icono de engranaje (`Settings`) al costado del nombre del usuario en la fila superior del perfil y en el muelle de iconos colapsado (`IconBar 3`), con accesibilidad por teclado y tooltips informativos.
  2. **Modal de Ajustes (`SettingsModal`):** Diálogo Radix centrado y responsive que despliega la sección *"Paleta de Colores de Interfaz"* y *"Modo de Visualización"*.
  3. **Paleta Principal (Industrial INACAP):** Basada en la escala Zinc industrial (`#f4f4f5` / `#18181b`), con acento institucional INACAP (`#dc2626`) y estados técnicos normalizados.
  4. **Paleta B1 (Azul Acero & Indigo):** Implementación de la paleta B1 detallada en `SKILLS/Design.md` con 8 swatches técnicos interactivos: Smart Blue (`#0466c8`), Steel Azure (`#0353a4`), Regal Navy (`#023e7d`), Prussian Blue (`#002855`), Twilight Indigo (`#33415c`), Blue Slate (`#5c677d`), Slate Grey (`#7d8597`) y Cool Steel (`#979dac`).
  5. **Verificación de Cero Solapamiento:**
     - En la barra lateral: Se utilizaron anchos fijos con `shrink-0` para avatar (28px) y grupo de botones (44px), y `min-w-0 flex-1 truncate` para nombre y rol de usuario, impidiendo desbordes y solapes en `MIN_WIDTH = 180px`.
     - En el modal de ajustes: Se configuró un grid responsive (`grid-cols-1 md:grid-cols-2`) con swatches en `flex flex-wrap` y límites elásticos `line-clamp-2` que garantizan cero colisión en pantallas móviles y de escritorio.
  6. **Alineación con Nota L100 de AGENTS.md (Preservación de Fondos Neutros y Reflejo en Botones/Letras/Estados):**
     - Se preservan estrictamente los colores base blanco y negro neutro en canvas y paneles (con micro-variación sutil permitida, sin saturar fondos con colores invasivos).
     - Los colores de la paleta B1 se reflejan en los tonos de botones (`btn-primary`, botones CTA, rings), letras específicas (enlaces activos de navegación, encabezados, metadatos en Blue Slate y Cool Steel) y estados de entidades (dots y badges semánticos) sin perder la estética y densidad principal.
- **Verificación:**
  - `pnpm --filter @sgia/web test`: 27 archivos pasados, 132 tests aprobados (100% pasando).
  - `pnpm typecheck`: 5/5 paquetes aprobados sin errores de TypeScript.

---

## FIX-003: Corrección de Lentitud en Sidebar al Arrastrar y Capa Transparente en Modo Colapsado

- **Fecha:** 2026-10-10
- **Módulo:** UI Layout / Sidebar (`apps/web`) — [REQ-DISEÑO]
- **Archivos Modificados / Creados:**
  - [`apps/web/src/layouts/app-layout.tsx`](apps/web/src/layouts/app-layout.tsx)
- **Requerimientos Implementados:**
  1. **Arrastre de Panel sin Lag:** Se ha eliminado el lag drástico al arrastrar el separador del sidebar para cambiar su ancho. Esto se logró eliminando la transición CSS (se aplica `transition-none`) exclusivamente cuando `isDragging === true` y procesando el evento `mousemove` a 60FPS usando `requestAnimationFrame`. La transición de `duration-200 ease-out` vuelve al soltar el ratón (`isDragging === false`).
  2. **Arrastrar para Colapsar (Snap to Collapse):** Se ha añadido la regla lógica al `mousemove` donde si `e.clientX` cae por debajo de `COLLAPSE_THRESHOLD = 130`, automáticamente dispara `setIsCollapsed(true)`. Si es mayor a 130, actualiza dinámicamente el ancho respetando el `MIN_WIDTH = 180px`.
  3. **Corrección de Capa Subyacente en Modo Colapsado:** Cuando el sidebar entra en modo `isCollapsed = true` (por ej., pulsando el botón superior o arrastrando debajo de 130px), ahora asume estilos de `bg-transparent border-none shadow-none` en lugar de mantener la base sólida. De este modo, los docks flotantes (ej. `IconBar 1, 2 y 3`) flotan libremente sobre el canvas gris del body sin que se vea una franja lateral debajo de ellos.
  4. **Corrección de Separador en Modo Colapsado:** Se oculta totalmente el `div role="separator"` (opacidad 0) en estado colapsado, preservando su funcionalidad y previniendo cortes visuales sobre el dock flotante.
- **Verificación:**
  - `pnpm --filter @sgia/web test`: 28 archivos pasados, 135 tests aprobados (100% pasando).
  - `pnpm typecheck`: Completado sin errores.

---

## FIX-004: Separación Lateral y Centrado Permanente de IconBars en Modo Colapsado

- **Fecha:** 2026-10-10
- **Módulo:** UI Layout / Sidebar (`apps/web`) — [REQ-DISEÑO]
- **Archivos Modificados:**
  - [`apps/web/src/layouts/app-layout.tsx`](apps/web/src/layouts/app-layout.tsx)
  - [`TASKS/REQ-DISEÑO.md`](TASKS/REQ-DISE%C3%91O.md)
- **Requerimientos Implementados:**
  1. **Margen de Respiración Lateral:** El contenedor colapsado ahora tiene un ancho de `64px` con padding horizontal `px-2` y vertical `py-3`, evitando que los muelles `bar-well` (ancho unificado `48px`) queden pegados a los límites izquierdo y derecho de la pantalla o del canvas.
  2. **Centrado Absoluto de Navegación de Funciones:** El contenedor central de módulos (`IconBar 2` con `GlassIconBar`) incluye ahora `justify-center items-center`, asegurando que el bloque de accesos directos permanezca centrado en el medio de la pantalla (eje vertical y horizontal) con independencia de la altura del viewport o de cuántos módulos tenga habilitado el rol.
  3. **Actualización de Requisitos en REQ-DISEÑO.md:** Se documentaron formalmente ambos ítems en la lista de requisitos.
- **Verificación:**
  - `pnpm --filter @sgia/web test src/layouts/app-layout.test.tsx`: 7 tests pasando.
  - `pnpm typecheck`: En ejecución sin errores.

---

## FIX-005: Eliminación de Caracteres Literales `\n` en Filas de Tabla de Inventario

- **Fecha:** 2026-10-10
- **Módulo:** Módulo Inventario (`apps/web`) — [REQ-03-REQ-04-INVENTARIO-PRODUCTOS]
- **Archivos Modificados:**
  - [`apps/web/src/features/inventario/components/inventario-table.tsx`](apps/web/src/features/inventario/components/inventario-table.tsx)
- **Requerimientos Implementados:**
  1. Se eliminó el literal `\n` que se encontraba renderizado como texto sin escapar al final del mapeo de celdas en el `<tr>` de cada fila del `<tbody>` (línea 526).
- **Verificación:**
  - `git grep -n "\\\\n" apps/web/src/` no devuelve ocurrencias indebidas.
  - Tests del módulo de inventario pasando con éxito.

---

## FIX-006: Habilitación de Rutas para Pañol (Préstamos, Ubicaciones, Historial) y Ocultación de Proveedores

- **Fecha:** 2026-10-11
- **Módulo:** Enrutamiento y Navegación (`apps/web`) — [REQ-05, REQ-10, REQ-11]
- **Archivos Modificados / Creados:**
  - [`apps/web/src/app.tsx`](apps/web/src/app.tsx)
  - [`apps/web/src/layouts/app-layout.tsx`](apps/web/src/layouts/app-layout.tsx)
  - [`apps/web/src/features/auth/types/roles.ts`](apps/web/src/features/auth/types/roles.ts)
  - [`apps/web/src/features/ubicaciones/pages/ubicaciones-page.tsx`](apps/web/src/features/ubicaciones/pages/ubicaciones-page.tsx)
  - [`apps/web/src/features/ubicaciones/pages/ubicaciones-page.test.tsx`](apps/web/src/features/ubicaciones/pages/ubicaciones-page.test.tsx)
  - [`apps/web/src/features/prestamos/pages/prestamos-menu-page.tsx`](apps/web/src/features/prestamos/pages/prestamos-menu-page.tsx)
  - [`apps/web/src/features/prestamos/pages/prestamos-menu-page.test.tsx`](apps/web/src/features/prestamos/pages/prestamos-menu-page.test.tsx)
- **Problema Solucionado:**
  1. Al hacer clic en el sidebar en las opciones de **Préstamos** (`/prestamos`), **Ubicaciones** (`/ubicaciones`) e **Historial** (`/historial`), el router no tenía declaradas las rutas exactas correspondientes o los permisos en `roles.ts`, cayendo en el catch-all `*` y redirigiendo a la ruta por defecto del rol PAN-01 (`/inventario`).
  2. La opción **Proveedores** aparecía en la barra lateral para el rol Pañolero (`PAN-01`) cuando solo corresponde a Dirección (`DIR-01`) y Administración (`AD-01`).
- **Solución Implementada:**
  1. **Ruta `/prestamos`:** Creado `PrestamosMenuPage` como centro operativo de mesón, permitiendo acceder a Mostrador y Devoluciones (`/prestamos/mostrador`), Cola de Solicitudes Remotas (`/prestamos/cola`) e Historial (`/prestamos/historial`).
  2. **Ruta `/ubicaciones`:** Creada la página completa de Ubicaciones Físicas y Cajones (`UbicacionesPage`) conectada con los endpoints de API (`useLocations` y `useCajones` de REQ-05).
  3. **Ruta `/historial`:** Agregada ruta en `app.tsx` apuntando directamente a `HistorialPrestamosPage` (REQ-11).
  4. **Ocultación de Proveedores para PAN-01:** Removido `'PAN-01'` del array de roles de la ruta `/proveedores` en `navigation` de `app-layout.tsx`.
- **Verificación:**
  - 30 archivos de prueba pasados, 137 tests aprobados (100% éxito).
  - Verificación de tipos aprobada con cero errores en Turborepo.

---

## FIX-007: Implementación de Dashboards Analíticos (REQ-14) con Mock Data Contextual y Chart.js

- **Fecha:** 2026-10-12
- **Módulo:** Dashboards, Analítica y Métricas (`apps/web`) — [REQ-14]
- **Archivos Modificados / Creados:**
  - [`apps/web/src/features/dashboard/data/mock-metrics.json`](apps/web/src/features/dashboard/data/mock-metrics.json)
  - [`apps/web/src/features/dashboard/types/metrics.ts`](apps/web/src/features/dashboard/types/metrics.ts)
  - [`apps/web/src/features/dashboard/hooks/use-metrics.ts`](apps/web/src/features/dashboard/hooks/use-metrics.ts)
  - [`apps/web/src/features/dashboard/components/metric-strip.tsx`](apps/web/src/features/dashboard/components/metric-strip.tsx)
  - [`apps/web/src/features/dashboard/components/dynamic-chart-card.tsx`](apps/web/src/features/dashboard/components/dynamic-chart-card.tsx)
  - [`apps/web/src/features/dashboard/components/chart-builder-modal.tsx`](apps/web/src/features/dashboard/components/chart-builder-modal.tsx)
  - [`apps/web/src/features/dashboard/pages/dashboard-page.tsx`](apps/web/src/features/dashboard/pages/dashboard-page.tsx)
  - [`apps/web/src/features/dashboard/dashboard-page.test.tsx`](apps/web/src/features/dashboard/dashboard-page.test.tsx)
  - [`TASKS/REQ-14-DASHBOARDS-ANALITICA.md`](TASKS/REQ-14-DASHBOARDS-ANALITICA.md)
- **Requerimientos Implementados:**
  1. **Generación de Mock Data Contextual (`mock-metrics.json`):** Archivo JSON con datos del pañol TI (Routers Cisco 4321, Switches Catalyst 2960, Multímetros Fluke, kits Arduino/IoT, etc.), respetando el disclaimer de desarrollo previo a la API GraphQL.
  2. **Cinta Métrica Ejecutiva (`MetricStrip`):** Con 8 indicadores estratégicos compactos (activos disponibles, en préstamo, en taller, de baja, préstamos hoy, tasa de atrasos, alertas críticas y rotación mensual).
  3. **Visualización con Chart.js y react-chartjs-2:** Integración con estilos zed.dev dual-theme para gráficos de Barras (`Bar`), Líneas (`Line`), Donas (`Doughnut`) y Áreas Polares (`PolarArea`).
  4. **3 Plantillas Predeterminadas:**
     - *Plantilla 1:* Operaciones y Movimiento de Pañol.
     - *Plantilla 2:* Demanda y Desgaste por Carrera.
     - *Plantilla 3:* Salud del Inventario y Ciclo de Vida.
  5. **Constructor Dinámico de Gráficos (`ChartBuilderModal`):**
     - Permite seleccionar Entidad, Métrica/Agregación, Tipo de Gráfico y Rango Temporal.
     - Validación obligatoria de máximo 5 gráficos por plantilla.
     - Detección y rechazo de gráficos duplicados idénticos.
     - Eliminación asistida con confirmación (`ConfirmDialog`).
     - Persistencia en `localStorage`.
  6. **Notación `[p]` de Parcial:** Se actualizaron las tareas en `REQ-14-DASHBOARDS-ANALITICA.md` con la marca `[p]` indicando su estado simulado con mock data hasta la conexión del backend GraphQL.
- **Verificación:**
  - 31 archivos de prueba pasados, 140 tests aprobados en Vitest (100%).
  - `pnpm typecheck` validado en los 5 paquetes con 0 errores.

---

## REWORK-F1: Configuración de Claude Code

- **Fecha:** 2026-10-27
- **Archivos Modificados:** `CLAUDE.md`, `.claude/settings.json`, `.claude/skills/sgia-design/`, `.claude/commands/`
- **Cambios:** `CLAUDE.md` en la raíz; permisos en `settings.json` (permitir typecheck/lint/test, pedir confirmación en install/commit/push, denegar `rm -rf`, `push --force`, `reset --hard`); `SKILLS/Design.md` migrado al skill `sgia-design` con paletas en `references/paletas.md`; comandos `/verificar` y `/nueva-pantalla`.

---

## REWORK-F2: Conflictos de diseño AGENTS.md vs SKILLS/Design.md resueltos

- **Fecha:** 2026-10-27
- **Módulo:** Documentación de diseño
- **Archivos Modificados:** `AGENTS.md`, `SKILLS/Design.md`, `.claude/skills/sgia-design/SKILL.md`, `CLAUDE.md`, `rework.md`
- **Decisiones (según el código existente en `apps/web`):**
  1. **Canvas:** `bg-zinc-100 dark:bg-zinc-950` (27 archivos; ninguno usa `slate-50`).
  2. **Rojo en CTA:** no. `Button` `primary` es monocromo; el rojo queda para etiqueta de sede y paradas críticas.
  3. **Badges:** componente `Badge` (pastilla tintada con borde + `dot` opcional).
  4. **Paletas alternativas:** la nota de preservación de fondos sigue vigente.

---

## REWORK-F3: Limpieza de documentación

- **Fecha:** 2026-10-27
- **Archivos Modificados:** `AGENTS.md`, `FIXES/CHANGELOG-FIXES.md`, `ENDPOINTS.md`, `TASKS/REQ-03-REQ-04-INVENTARIO-PRODUCTOS.md`, `TASKS/REQ-05-UBICACION-FISICA.md`, `TASKS/REQ-06-ALERTAS-STOCK-CRITICO.md`, `README.md`, `rework.md`
- **Cambios:**
  1. Rutas `file:///home/alerrsi/...` reemplazadas por rutas relativas a la raíz del repo (`AGENTS.md`, este changelog).
  2. Nombre oficial del sistema: "Sistema de Gestión de Inventario y Activos" (ENDPOINTS.md y 3 TASKS corregidos).
  3. Nombre oficial del repositorio: `FrondEnd-SGIA` (igual al remoto); el árbol de `AGENTS.md` §2 lo usa.
  4. `AGENTS.md` §5 reducido a un resumen que apunta al skill `sgia-design` (170 → 129 líneas).
  5. `README.md`: sección "Para agentes de IA".

---

## REWORK-F4: Estado de requisitos alineado con el código

- **Fecha:** 2026-10-27
- **Archivos Modificados:** `TASKS/README.md`, `rework.md`
- **Cambios:** estados recalculados con las casillas de cada `TASKS/REQ-*.md` y el código de `apps/` y `packages/`. REQ-03 a REQ-07 y REQ-10 a REQ-12 pasan de Pendiente a Completado; REQ-01 baja de 80% a 48%; REQ-09 pasa a Parcial; REQ-14 a En Progreso; REQ-NF baja de 60% a 17%.

---

## REWORK-F5: Limpieza de código (lint y duplicados)

- **Fecha:** 2026-10-27
- **Cambios:**
  1. `toogle.tsx` (implementación) y `toggle.tsx` (reexportación de 2 líneas) fusionados en `toggle.tsx`.
  2. ESLint compartido: parámetros y variables con prefijo `_` no cuentan como no usados.
  3. Eliminados todos los `any` de `apps/web` (lint web: 29 → 0), usando los tipos de `@sgia/types` que ya existían (`BorradorProducto`, `InvoiceScanResponse`, `UpdateUsuarioPayload`, `Cajon`). `UpdateUsuarioPayload.area` acepta `null`.
  4. `iconbar.tsx`: quitado un `eslint-disable` de una regla no cargada.
  5. `cola-prestamos-page.tsx`: `usePendingLoans` ya devuelve `PaginatedResponse`, se quitó la rama de array.
- **Verificación:** typecheck 5/5, 155 tests pasan, `pnpm --filter @sgia/web lint` sin errores.
  6. `mock-metrics.json` movido de `dashboard/data/` a `dashboard/mocks/` (lo usa `use-metrics.ts` en producción hasta conectar GraphQL).
  7. `usuarios/lib/run.ts` se mantiene: es lógica de RUN chileno, no una utilidad genérica. `apps/mobile` no tiene tests ni Jest (decisión: documentado, no se agrega).
- **Nota:** el lint móvil (6 errores, ver `FIXES/baseline-lint-mobile.txt`) no corría antes porque Turbo se detenía en el fallo de web; se corrigió en F6.

---

## REWORK-F6: Verificación final

- **Fecha:** 2026-10-27
- **Resultado:** `pnpm install` sin errores; typecheck 5/5; 155 tests pasan (igual que la línea base); lint web y móvil 0 errores (el móvil tenía 6 en `FIXES/baseline-lint-mobile.txt`, corregidos).
- **Lint móvil (6 → 0):** en `explore.tsx` e `index.tsx` el estado de carga arranca en `true` en vez de activarse dentro del `useEffect` (`react-hooks/set-state-in-effect`); `explore.tsx` hace el fetch inicial directo en el efecto; comillas escapadas con `&quot;` (`react/no-unescaped-entities`).

---

## REQ-01 móvil: login nativo

- **Fecha:** 2026-10-27
- **Cambios:** pantalla de login (`features/auth/login-screen.tsx`, RHF, `device_name: 'mobile'`), `AuthProvider` con restauración de sesión y rechazo de roles distintos de `PRO-01`, `TokenStorage` con `expo-secure-store` (`config/api.ts`), gate de autenticación en `_layout.tsx` y botón "Cerrar sesión" en Mis Solicitudes.
- **Dependencias nuevas en móvil:** `expo-secure-store`, `@tanstack/react-query`, `react-hook-form`.
- **Pendiente:** NativeWind no está instalado, se usó `StyleSheet`; sin test de integración del login; URL de API vía `EXPO_PUBLIC_SGIA_API_URL`.

---

## REQ-01 móvil: login nativo

- **Fecha:** 2026-10-27
- **Cambios:** pantalla de login (`features/auth/login-screen.tsx`, RHF, `device_name: 'mobile'`), `AuthProvider` con restauración de sesión y rechazo de roles distintos de `PRO-01`, `TokenStorage` con `expo-secure-store` (`config/api.ts`), gate de autenticación en `_layout.tsx` y botón "Cerrar sesión" en Mis Solicitudes.
- **Dependencias nuevas en móvil:** `expo-secure-store`, `@tanstack/react-query`, `react-hook-form`.
- **Pendiente:** NativeWind no está instalado, se usó `StyleSheet`; sin test de integración del login; la URL de la API se toma de `EXPO_PUBLIC_SGIA_API_URL`.

---

## REQ-01 web: cambio de contraseña y sesiones activas

- **Fecha:** 2026-10-28
- **Cambios:** `ChangePasswordDialog` (RHF + Zod: 8+ caracteres con letras y números, confirmación coincidente) y `SessionsDialog` (lista de `GET /api/tokens`, botón "Cerrar otras sesiones"). Se abren desde la nueva sección "Cuenta y seguridad" de Ajustes.
- **api-client:** hooks `useChangePassword`, `useTokens`, `useRevokeOtherTokens`. `fetchTokens` ahora lee `response.tokens` (la API devuelve `{ tokens: [...] }`; antes devolvía el objeto entero).
- **Limitación:** la API no marca cuál es la sesión actual, así que no hay botón para cerrar una sesión individual (`DELETE /api/tokens/{id}`) por riesgo de cerrar la propia.
- **Verificación:** typecheck 5/5, lint 0, 157 tests pasan (+2 del diálogo de contraseña).

---

## REQ-01: cierre

- **Fecha:** 2026-10-28
- **Cambios:** test de integración del login web (`login.test.tsx`) con `AuthProvider` real y `fetch` simulado: login exitoso (token guardado y redirección por rol), 401, 422 y rechazo de `PRO-01` en web.
- **Estado:** REQ-01 sin casillas pendientes. El login móvil se probó a mano contra la API real (navegador); `apps/mobile` sigue sin Jest, decisión de F5.

---

## REQ-14: dashboard conectado a `/api/metrics` (GraphQL)

- **Fecha:** 2026-10-30
- **Contrato:** `metrics.md` (raíz). Implementado según su checklist §9.
- **api-client:** `services/metrics.ts` sin datos de respaldo (propaga `errors[0].message`; 401/403 vía `post`), `buildMetricInput` envía solo campos del contrato; `useExecutiveKpis`/`useCustomMetric` con `retry: false` y clave sin `title`; se eliminó `useBatchMetrics`. `KpiTimeRange` (sin `CUSTOM`) en `packages/types`; `summary` ahora `string | null`.
- **Web:** se eliminó `hooks/use-metrics.ts` y `mocks/mock-metrics.json`; tipos del dashboard reexportan `@sgia/types`. `groupBy` por entidad según §4 (fuera `CAREERS.level`); `TOTAL`/`AVERAGE` ocultos en `ALERTS` y `MAINTENANCE`; `CUSTOM` con fechas; `limit`. `sanitizeCharts` limpia plantillas viejas de `localStorage` con `groupBy` inválidos.
- **Menú de gráficos:** `ChartConfigModal` reemplaza al asistente post-drop y al constructor (sin uso). Se abre al soltar un widget (zona destacada, ranuras) o al pulsar «Añadir» del catálogo; permite cambiar tipo, entidad, cálculo, agrupación, período, límite y título, con sugerencias por tipo.
- **Gráficos:** `MetricChart` + `lib/chart-format.ts`: registro selectivo de Chart.js, paleta sin rojo (rojo solo en semántica crítica), colores cíclicos, `secondaryValue` como segunda serie, leyenda por `category`, `%` en `RATE`, etiquetas truncadas, estados "sin datos", error y sin permisos. Se neutralizó el rojo de banners, zona de soltado y paleta.
- **Verificación:** typecheck web/api-client/types sin errores, lint web 0, 177 tests pasan (+20 en `metrics-api.test.tsx`). `apps/mobile` no compila por dependencias sin instalar (preexistente, ajeno a este cambio).
- **Pendiente:** previsualización en vivo en el menú; no se probó contra el backend real ni se revisó el render visual en navegador.


---

## FIX-008: Capa de datos para el plan Equipos (unidades, carreras, campos nuevos)

- **Fecha:** 2026-10-31
- **Módulo:** `packages/types` y `packages/api-client` según `ENDPOINTS.md` (rama backend `plan/modelos-y-equipos`)
- **Cambios:**
  - Tipos nuevos en `packages/types/src/unidad.ts`: `EquipmentUnit`, estados, `Career`, payloads.
  - Servicios y hooks en `packages/api-client/src/{services,hooks}/units.ts`: unidades (`/products/{id}/units`, `/equipment-units/*`, código de barras, hoja de vida, escaneo `by-code`), carreras (`/careers`), foto de evidencia.
  - `Producto`: `type` (`maqueta`), `category_id`, `career_id`, mantención, `reference_price`, cantidades en reparación/baja. Nuevo `updateProductCondition` (`PATCH /products/{id}/condition`, solo insumos). `setProductoActivo` ahora usa `PATCH /products/{id}/status`.
  - Ubicaciones: `storeroom_id`, `building`, `floor`; cajones: `barcode`. Proveedor: `rut`, `address`.
  - Préstamos: `unit_ids` en checkout/checkin, `deliverLoan(id, payload?)` con `items[{item_id, unit_ids}]`, `storeroom_id`, `delivered_quantity`, `returned_quantity`, `units[]`.
  - Informes de novedades: `equipment_unit_id`, `request_type`, `evidence_photo`.
- **Verificación:** typecheck web/api-client/types sin errores, 177 tests web pasan. `apps/mobile` no compila por dependencias sin instalar (preexistente).
- **Pendiente:** pantallas (detalle de producto con tabla de unidades, selector de unidad en novedades, devolución por unidad, `category_id` obligatorio en alta de producto, quitar campos de cantidad al editar equipos). Los checkboxes de `ENDPOINTS.md` siguen sin marcar.


---

## FIX-009: Módulo de Compras y Adquisiciones (REQ-08)

- **Fecha:** 2026-11-01
- **Módulo:** `apps/web` (`features/compras`), `packages/api-client`, `packages/types` — [REQ-08](TASKS/REQ-08-COMPRAS-ADQUISICIONES.md)
- **Cambios:**
  - Tipos: `PurchaseStatus` queda en `pendiente | en_camino | completa` (la API ya no tiene `rechazada`); `PurchaseOrder` suma `code`, `received_at`, `guide_number`, `arrival_document_url`.
  - api-client: los servicios de compras desenvuelven `data` y normalizan montos; nuevo `downloadPurchaseArrivalDocument` (`GET /purchases/{id}/arrival-document`).
  - Web: ruta `/compras` (AD-01, DIR-01, PAN-01) con tabla, filtros por estado y búsqueda; formulario de orden desde cotización aceptada o compra directa (solo AD-01/DIR-01); detalle con transiciones según `allowed_transitions`, confirmación de llegada y registro de guía/factura (`arrival-scan`). `PurchaseStatusBadge`.
  - Cotizaciones: «Generar orden de compra» ahora aparece con cotización `aceptada` (antes `completa`) y abre `/compras?cotizacion={id}`.
- **Verificación:** typecheck web/api-client/types sin errores, 184 tests web pasan (+2). `apps/mobile` no compila por dependencias sin instalar (preexistente).
- **Pendiente:** no probado contra el backend real; la forma exacta del Resource de compra (`code`, `total_amount`) se asumió y el normalizador tolera `total`.

---

## FIX-010: Presupuestos anuales e ingreso de facturas con descuento de presupuesto (REQ-16 / REQ-17)

- **Fecha:** 2026-11-03
- **Módulo:** `apps/web` (`features/presupuestos`, `features/ingresos-factura`, `features/compras`, `features/inventario`), `packages/api-client`, `packages/types` — [REQ-16 / REQ-17](TASKS/REQ-16-REQ-17-PRESUPUESTOS-INGRESO-FACTURAS.md)
- **Cambios:**
  - Tipos: `presupuesto.ts` (`AnnualBudget`, `BudgetSummaryRow`, `BudgetMovement` con los 6 tipos del ledger confirmados en el backend, `BudgetSpending`, `BudgetMonthly`) e `ingreso-factura.ts` (`InvoiceIntake`, OCR, payload de confirmación). `PurchaseStatus` suma `cancelada`; `PurchaseOrder` suma `annual_budget_id` y `reserved_amount`; `CreatePurchasePayload` exige `annual_budget_id` y `unit_price`.
  - api-client: servicios y hooks de `/budgets` (lista, resumen, detalle, movimientos, gasto, mensual, CRUD) y `/invoice-intakes` (lista, detalle, subida multipart, confirmar, anular, archivo autenticado). Montos string → number. `useCancelPurchase`. Crear/cancelar compra y confirmar/anular ingreso invalidan `budgets` (y productos, unidades y compras cuando corresponde).
  - Compras (fase 1): formulario reescrito con React Hook Form + Zod (presupuesto obligatorio con disponible visible, `unit_price` obligatorio, `422` en `total` mostrado junto al presupuesto); detalle con presupuesto/reserva, «Cancelar compra» y «Registrar factura e ingresar stock»; filtro `cancelada`.
  - Presupuestos (fase 2): ruta `/presupuestos` (AD-01, DIR-01) con cinta métrica, tabla TanStack por año con barra de ejecución, alta/edición/eliminación y panel lateral con pestañas Movimientos, Gasto, Mensual (Chart.js con paleta validada y tabla de respaldo) y Facturas.
  - Ingresos de factura (fase 3): ruta `/ingresos-factura` (AD-01, DIR-01) con bandeja filtrable, subida (archivo + presupuesto + compra opcional, manejo de `429` y OCR no disponible), revisión lado a lado con el archivo, asociación automática por nombre, alta rápida de producto (cantidad 0), cajón obligatorio para equipos/maquetas, aviso de monto y anulación con reversa.
  - Inventario: se retira `factura-upload-modal` (`POST /api/invoices/scan`); el botón «Ingresar por factura» lleva a `/ingresos-factura`.
  - Corrección: los `select` numéricos con valor inicial (cotización preseleccionada, producto asociado por OCR) se controlan con `Controller`; registrados sin controlar no mostraban el valor inicial.
  - Tests preexistentes con errores de tipo (`purchase-hooks.test.tsx`, `producto-unidades-panel.test.tsx`) ajustados a `noUncheckedIndexedAccess`.
- **Verificación:** `pnpm --filter @sgia/web typecheck` y `lint` sin errores; typecheck de `api-client` y `types` sin errores; 204 tests web pasan (42 archivos, +19 tests). `apps/mobile` no compila por dependencias sin instalar (preexistente).
- **Pendiente:** no probado contra el backend real. Los selectores cargan hasta 100 productos/cajones/presupuestos. DIR-01 ve todas las carreras al crear un presupuesto (el `UserResource` no expone sus carreras; el backend responde `403`). El tipo `ajuste` del ledger no trae dirección: se muestra `notes`.

---

## FIX-011: Notificaciones visibles sobre modales y sheets

- **Fecha:** 2026-11-03
- **Módulo:** Notificaciones globales (`apps/web`)
- **Archivos Modificados:**
  - [`apps/web/src/index.css`](apps/web/src/index.css)
- **Problema:** con un `Dialog` o `Sheet` abierto, los toasts de `sileo` quedaban detrás del overlay (`backdrop-blur`) y se veían difuminados. El viewport de sileo trae `z-index: 50`, igual que los overlays (`z-50` / `z-[60]`), y el portal del modal se monta después en el DOM, por lo que lo tapaba.
- **Corrección:** override `[data-sileo-viewport] { z-index: 100; }` en `index.css`, por encima de cualquier capa de la app.
- **Verificación:** `pnpm --filter @sgia/web typecheck` sin errores; 204 tests web pasan (42 archivos). `apps/mobile` sigue sin compilar por dependencias sin instalar (preexistente).

---

## FIX-012: Alta de producto con tipo, categoría y carrera (PAN-01 lee catálogos)

- **Fecha:** 2026-11-03
- **Módulo:** Inventario (`apps/web`) — [ENDPOINTS.md §2.0 y §3](ENDPOINTS.md)
- **Contexto:** `ENDPOINTS.md` abre `GET /api/categories` y `GET /api/careers` a `PAN-01`. El formulario de inventario no enviaba `category_id` (obligatorio en `POST /api/products`), así que el alta respondía `422`.
- **Archivos Modificados / Creados:**
  - [`apps/web/src/features/inventario/components/producto-form-dialog.tsx`](apps/web/src/features/inventario/components/producto-form-dialog.tsx)
  - [`apps/web/src/features/inventario/lib/producto-form-schema.ts`](apps/web/src/features/inventario/lib/producto-form-schema.ts) (nuevo)
  - [`apps/web/src/features/inventario/producto-form-schema.test.ts`](apps/web/src/features/inventario/producto-form-schema.test.ts) (nuevo)
  - `apps/web/src/features/presupuestos/pages/presupuestos-page.tsx`, `components/budget-select.tsx` (comentarios: DIR-01 ya no está limitado a sus carreras)
- **Cambios:**
  - Campos nuevos en alta/edición: `type` (`insumo`/`equipo`/`maqueta`), `category_id` (obligatorio) y `career_id`.
  - Validación de UX (Zod): un insumo sin código de barras exige carrera; un equipo/maqueta con cantidad > 0 exige carrera y cajón (`cajon_id` o `sala` + `cajon`).
  - Alta de equipo/maqueta: la cantidad se rotula «Unidades a crear».
  - Edición de equipo/maqueta: la cantidad queda de solo lectura y no se envía en el `PATCH`, porque el backend responde `422` si llega.
  - Presupuestos (gestión DIR-01, resumen, ledger, gasto, mensual), ingresos de factura (`purchase_id`, anular confirmados) y compras (`annual_budget_id`, `unit_price` obligatorio, `cancel`) ya estaban implementados en FIX-009/FIX-010.
- **Verificación:** `pnpm --filter @sgia/web typecheck` y `lint` sin errores; 212 tests web pasan (43 archivos, +8 tests).
- **Pendiente:** el cliente no sabe si la carrera elegida tiene `code`. Si no lo tiene, el backend responde `422` y el formulario muestra su mensaje. No probado contra el backend real.

---

## FIX-013: Presupuestos en tarjetas (hasta 3 por fila)

- **Fecha:** 2026-11-03
- **Módulo:** Presupuestos (`apps/web`) — REQ-16
- **Archivos:**
  - [`apps/web/src/features/presupuestos/components/budget-card.tsx`](apps/web/src/features/presupuestos/components/budget-card.tsx) (nuevo)
  - [`apps/web/src/features/presupuestos/components/budget-summary-grid.tsx`](apps/web/src/features/presupuestos/components/budget-summary-grid.tsx) (nuevo, reemplaza `budget-summary-table.tsx`, eliminado)
  - [`apps/web/src/features/presupuestos/budget-summary-grid.test.tsx`](apps/web/src/features/presupuestos/budget-summary-grid.test.tsx) (nuevo)
  - `components/budget-execution-bar.tsx` (prop `barClassName` para ancho flexible), `pages/presupuestos-page.tsx`
- **Cambios:** la tabla del resumen pasa a una grilla de tarjetas (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`) dentro del mismo marco con el selector de año. Cada tarjeta trae el código de la carrera en `font-mono`, el año, el disponible destacado, la barra de ejecución a todo el ancho y el desglose inicial / reservado / consumido. Clic o Enter abre el detalle, y el menú `MoreHorizontal` (editar / eliminar) solo aparece a AD-01 y DIR-01. Las tarjetas se ordenan por carrera; se pierde el ordenamiento por columna de la tabla.
- **Verificación:** `pnpm --filter @sgia/web typecheck` y `lint` sin errores; 217 tests web pasan (44 archivos, +5 tests).

---

## FIX-015: Interfaces web del profesor (PRO-01) — REQ-21

- **Fecha:** 2026-11-05
- **Módulo:** `apps/web` (`features/profesor`, `features/auth`, `layouts`), `packages/types`, `packages/api-client` — [REQ-21](TASKS/REQ-21-PROFESOR-WEB.md)
- **Cambios:**
  1. **Acceso:** `PRO-01` pasa a ser rol web (`WEB_ROLES`), con inicio en `/profesor/solicitudes`; el menú se reduce a Catálogo, Mis solicitudes y Novedades y las rutas del panel le devuelven acceso denegado (y viceversa). Acceso rápido «PRO-01 (Profesor)» (`docente@sgia.cl`) en el login.
  2. **Catálogo y nueva solicitud:** carrera, asignatura, fecha, hora de inicio y término, pañol, laboratorio (salas y talleres del pañol elegido) y lista de insumos con cantidad ≤ stock. El profesor es el usuario autenticado. Se envían `start_time`, `end_time`, `storeroom_id` y `location_id`; el backend deriva `room` y `time_block` (el móvil sigue con `room`/`time_block`).
  3. **Mis solicitudes:** tabla con carrera, horario, laboratorio, pañol y estado, detalle con insumos y motivo de rechazo, y cancelación solo en `pendiente`. Las fechas sin hora (`loan_date`, `report_date`) se muestran sin desfase de zona horaria (`formatDateOnly`).
  4. **Novedades:** lista propia, detalle con descarga del PDF y formulario con casillas por problema, firma en `<canvas>`, foto y vista previa del equipo por código.
  5. `api-client`/`types`: contrato nuevo de `POST /loans/requests` y lecturas (`career`, `storeroom`, `location`, `teacher`, horas) y filtro `storeroom_id` en ubicaciones.
- **Verificación:** `pnpm typecheck` y `pnpm --filter @sgia/web test` (325 tests) sin errores. Probado en Chromium contra la API real (`localhost:8000`, `docente@sgia.cl`): login con el acceso rápido, solicitud completa (creada, listada, detallada y cancelada) e informe con firma dibujada, foto y equipo por código (detalle y PDF 200). Hallazgos corregidos en esa prueba: la fecha del informe por defecto usaba el día UTC (`todayIso` ahora es local; de noche daba «fecha futura»), `report_date` se mostraba un día antes en el detalle (`formatDateOnly` compartido) y el detalle ofrecía al profesor los botones de cambio de estado, que el backend rechaza con 403 (`readOnly`). La base local necesitaba `php artisan migrate`. `normalizeRoleCode` devuelve `PRO-01` ante un rol desconocido, así que ese caso ya no se rechaza en el login web (el backend aplica los permisos).

---

## FIX-016: Solicitud remota ampliada en el pañol — cola por pañol, filtros y vencimiento (REQ-21)

- **Fecha:** 2026-11-05
- **Módulo:** `packages/types`, `packages/api-client`, `apps/web` (`features/prestamos`, `features/profesor`, `components/shared`) — [solicitud-prestamo-profesor](TASKS/solicitud-prestamo-profesor.md)
- **Cambios:**
  1. **Cola del pañol (`GET /loans/pending`):** cada tarjeta muestra profesor (`teacher`), fecha y horario, laboratorio, pañol y carrera; los préstamos antiguos caen a `time_block`/`room`. `PAN-01` ve la cola de su pañol (lo filtra el backend); `AD-01` tiene un selector de pañol que envía `?storeroom_id=` (`PendingLoanParams`).
  2. **Historial y exportación (`GET /loans`, `/loans/export`):** filtros nuevos de pañol, laboratorio (salas y talleres del pañol elegido) y fecha de actividad (`storeroom_id`, `location_id`, `loan_date`), también en la exportación. La columna «Laboratorio / Pañol» y el detalle muestran laboratorio, pañol, fecha de actividad y horario.
  3. **Formulario del profesor:** vencimiento opcional (`due_date`, no anterior a la fecha de la actividad; vacío = mismo día) y los `422` del backend se muestran junto a cada campo (`items.{i}.quantity` con el stock del pañol, `location_id`, etc.).
  4. Selectores compartidos `StoreroomSelect` y `LaboratorySelect`; los formateadores de préstamo (`loanSchedule`, `loanLaboratory`, `loanStoreroom`, `loanTeacher`, `loanCareer`) pasan a `features/prestamos/lib/loan-display.ts`.
- **Verificación:** `pnpm typecheck` (5/5) y `pnpm --filter @sgia/web test` (337 tests) sin errores; lint limpio en los archivos tocados. No probado aún contra la API real.

---

## FIX-017: Revisión de solicitudes remotas y elección de unidades en el pañol (REQ-10)

- **Fecha:** 2026-11-08
- **Módulo:** `packages/types`, `packages/api-client`, `apps/web` (`features/prestamos`) — [REQ-10](TASKS/REQ-10-OPERACION-PRESTAMOS-PANOL.md)
- **Cambios:**
  1. **Revisión (`GET /loans/{id}/review`):** la tarjeta de la cola cambia «Aprobar / Preparar» por «Revisar». El diálogo muestra los detalles de la solicitud y las unidades propuestas por el sistema, con código, número de serie, sala y cajón, ordenadas por sala y cajón. `LoanReviewDialog`, `LoanReviewUnitRow`, `useLoanReview` y `fetchLoanReview`.
  2. **Elección por código:** «Cambiar» acepta un código escrito o escaneado, que se busca en `available_units`. Un código no disponible o ya elegido muestra un error en línea y no cambia la selección. Las unidades cambiadas se marcan y se puede restablecer la propuesta. La lógica está en `lib/loan-review-selection.ts`.
  3. **Aprobación (`POST /loans/{id}/approve` con `items`):** se envían todas las unidades visibles. Con faltante, «Aprobar» queda deshabilitado. Ante un `422` se vuelve a pedir la revisión y se avisa que la propuesta pudo cambiar.
  4. **Corrección de `normalizePrestamo`:** antes se descartaban `id` y `units` de cada ítem, y `cajon` podía llegar como objeto y mostrarse como `[object Object]`. `approve`, `reject`, `checkout`, `deliver` y `checkin` leen ahora `loan` o `data`; antes normalizaban el envoltorio de la respuesta.
  5. **Tarjeta de la cola:** ya no inventa `Pañol` o `G-0` cuando falta la sala o el cajón.
- **Verificación:** `pnpm --filter @sgia/web test` (374 tests), typecheck de `apps/web`, `api-client` y `types`, y ESLint de `apps/web` sin errores. `pnpm typecheck` y `pnpm lint` fallan solo por errores previos de `apps/mobile`, que no se tocó.

---

## FIX-018: Préstamos limitados al pañol de `PAN-01` (REQ-10, REQ-11)

- **Fecha:** 2026-11-08
- **Módulo:** `apps/web` (`features/prestamos`) — [REQ-11](TASKS/REQ-11-HISTORIAL-AUDITORIA-PRESTAMOS.md)
- **Cambios:**
  1. **Backend:** `PAN-01` solo ve y opera los préstamos de su pañol, y solo registra presenciales ahí; `403` si son de otro. `active_loan` de una unidad viene `null` si el préstamo es de otro pañol. `DIR-01` y `AD-01` no se limitan.
  2. **Historial:** `PAN-01` ya no ve el filtro de pañol, y el filtro de laboratorio usa su pañol.

---

## FIX-019: Botón «Cambiar elementos» con escaneo en la revisión (REQ-10)

- **Fecha:** 2026-11-08
- **Módulo:** `apps/web` (`features/prestamos`) — [REQ-10](TASKS/REQ-10-OPERACION-PRESTAMOS-PANOL.md)
- **Cambios:**
  1. **Botón por producto:** «Cambiar elementos» reemplaza la acción «Cambiar» de cada fila. Es opcional: sin usarlo se aprueba la propuesta del sistema.
  2. **Escaneo:** `LoanReviewScanPanel` pide exactamente la cantidad solicitada, muestra el avance, avisa con sonido y mantiene el foco para el siguiente código. Los elementos se reemplazan al completar la cantidad.
  3. **Selección:** `scanUnit` reemplaza a `replaceUnitByCode`. Una unidad de la propuesta se puede escanear para conservarla.

---

## FIX-020: Carrera obligatoria en la solicitud móvil y lint de `apps/mobile` (REQ-09)

- **Fecha:** 2026-11-09
- **Módulo:** `apps/mobile` — [REQ-09](../TASKS/REQ-09-PRESTAMOS-REMOTOS.md)
- **Cambios:**
  1. **Selector de carrera:** la solicitud carga `GET /api/careers` y envía `career_id`, que el backend exige. Antes no se enviaba, y eso rompía `pnpm typecheck`.
  2. **Lint:** el error de `expo-secure-store` venía de una caché vieja en `.expo/cache/eslint`. No requirió cambios de código.
- **Verificación:** `pnpm typecheck` y `pnpm lint` pasan. Sin probar en un dispositivo.

---

## FIX-021: Cerrar sesión con cuenta desactivada (REQ-01)

- **Fecha:** 2026-11-09
- **Módulo:** `packages/api-client` (`http.ts`), compartido por web y móvil
- **Cambios:**
  1. **`403` con `code: "account_inactive"`:** si había un token en uso, cierra la sesión, también en descargas (`getBlob`).
  2. **Sin cambios:** un `403` sin ese código sigue siendo falta de permisos, y en el login, sin token, se muestra el mensaje del servidor.
- **Verificación:** `account-inactive.test.ts` (4 tests; 2 fallaban antes del arreglo).

---

## FIX-022: Accesos rápidos del login solo en desarrollo (REQ-21)

- **Fecha:** 2026-11-09
- **Módulo:** `apps/web` (`features/auth`) — [REQ-21](../TASKS/REQ-21-PROFESOR-WEB.md)
- **Cambios:**
  1. **Contraseña:** sale del código a `VITE_DEV_QUICK_LOGIN_PASSWORD` (`apps/web/.env.example`).
  2. **Visibilidad:** el bloque solo se muestra en `vite dev` y con la variable definida.
- **Verificación:** 3 tests nuevos en `login.test.tsx`. Un build de producción con `.env.local` presente no contiene ni la contraseña ni el bloque.
- **Pendiente:** la contraseña sigue en el historial de git. No debe usarse en producción (ahí la define `SEED_ADMIN_PASSWORD`).

---

## FIX-023: `pnpm lint` de `apps/web`

- **Fecha:** 2026-11-09
- **Módulo:** `apps/web` (`features/profesor/components/catalog-panel.tsx`)
- **Cambios:** se quitó un `eslint-disable` de `react-hooks/exhaustive-deps`, regla que la web no tiene configurada y que ESLint trataba como error.
- **Verificación:** `pnpm lint` pasa en todo el monorepo.

---

## FIX-024: Solicitud móvil: fecha, catálogo y mensajes de error (REQ-09)

- **Fecha:** 2026-11-09
- **Módulo:** `apps/mobile`, `packages/api-client`, `apps/web/src/lib/api-error.ts` — [REQ-09](../TASKS/REQ-09-PRESTAMOS-REMOTOS.md)
- **Cambios:**
  1. **Fecha:** se propone el día local en vez del día UTC. Requiere el cambio del backend `809511b`, que valida `loan_date` con el día de Chile; sin él, la fecha de hoy recibe `422` por la noche. Eso también corrige la web del profesor.
  2. **Catálogo:** la búsqueda usa `search` en el servidor, con espera de 300 ms entre teclas. Ya no se limita a los primeros 50 productos, y también avisa si no hay resultados o falla la carga.
  3. **Errores:** se muestra el mensaje de validación del backend. Los fallos `5xx` y de conexión tienen su propio mensaje.
  4. **`apiErrorToMessage`:** pasa a `api-client`; la web la reexporta desde `lib/api-error.ts`.
- **Verificación:** `pnpm typecheck`, `pnpm lint`, 392 tests web, `expo export --platform web` y `LoanRemoteRequestTest` en el backend. Móvil sin tests propios ni prueba en un dispositivo.

---

## FIX-025: El backend pasa a la hora de Chile

- **Fecha:** 2026-11-09
- **Módulo:** documentación (`ENDPOINTS.md`, `front-end.md`); el cambio está en el backend
- **Cambios:** la API opera en `America/Santiago`, y las fecha-hora pueden llegar con `-03:00`/`-04:00` o con `Z`. El cliente no requiere cambios: las interpreta con `new Date()` o usa solo la parte de la fecha.

---

## FIX-026: Actualización de `apps/mobile` a Expo SDK 58

- **Fecha:** 2026-11-09
- **Módulo:** `apps/mobile`, `apps/web/package.json`, `package.json`
- **Motivo:** Expo Go ya no permite abrir el proyecto con SDK 57.
- **Cambios:**
  1. **Dependencias:** Expo 58, React Native 0.88 y React 19.3, alineadas con `expo install --fix`. `@expo/dom-webview` y `@react-native/metro-config` se declaran explícitamente porque quedaban en versiones anteriores.
  2. **Una sola versión de React:** `pnpm.overrides` en la raíz y la web en 19.3. `packages/api-client` usa la copia de React de cada app, y dos versiones distintas rompen los hooks al ejecutar.
  3. **Tipos de React Native 0.88:** `useColorScheme` ya no devuelve `unspecified` y puede devolver `null`; los manejadores de `Pressable` y `TextInput` no aceptan directamente el `handleSubmit` de React Hook Form.
- **Verificación:** `expo-doctor` (20/20), `pnpm typecheck`, `pnpm lint`, 392 tests web, build de la web y `expo export` para Android, iOS y web. Pendiente de probar en Expo Go en un dispositivo.

---

## FIX-027: Lista desplegable y campo de fecha en la solicitud móvil

- **Fecha:** 2026-11-09
- **Módulo:** `apps/mobile` (Solicitud de Préstamo), `TASKS/REQ-09`, `TASKS/REQ-13`
- **Cambios:**
  1. **`SelectField`:** Carrera y Bloque Horario pasan de chips horizontales a lista desplegable vertical.
  2. **`DateField`:** la fecha deja de ser texto libre y usa el selector nativo (`@react-native-community/datetimepicker`) o `<input type="date">` en web. Muestra `DD-MM-AAAA`, sigue enviando `AAAA-MM-DD` y no permite fechas pasadas.
  3. **Especificación:** REQ-09 y REQ-13 fijan estos controles para los formularios móviles.
- **Verificación:** `pnpm typecheck`, lint de móvil, 392 tests web, `expo-doctor` (20/20) y `expo export` para Android y web. Móvil sin tests propios ni prueba en un dispositivo.

---

## FIX-028: Informe de novedades del pañolero y en la app móvil

- **Fecha:** 2026-11-09
- **Módulo:** `apps/web` (`/novedades`), `apps/mobile` (pestaña Novedades), `TASKS/REQ-13`, `ENDPOINTS.md`, `AGENTS.md`; el permiso de `PAN-01` está en el backend
- **Cambios:**
  1. **Pañolero:** la bandeja web muestra Nuevo informe solo a `PAN-01`, con el formulario del docente. Los textos dejan de asumir que reporta un docente.
  2. **Móvil:** pestaña Novedades con historial, detalle y formulario para `PRO-01`, con problemas en lista desplegable múltiple, fecha nativa, foto y firma.
  3. **Dependencias móviles:** `expo-image-picker`, `react-native-svg`, `react-native-view-shot`, `zod` y `@hookform/resolvers`.
- **Pendiente:** escanear el código del equipo, y ver el PDF, la firma y la foto desde el móvil.
- **Verificación:** `pnpm typecheck`, lint, 395 tests web, `expo-doctor` (20/20) y `expo export` para Android, iOS y web. Móvil sin tests propios ni prueba en un dispositivo.

---

## FIX-029: Enviar la foto del informe de novedades desde el móvil

- **Fecha:** 2026-11-09
- **Módulo:** `apps/mobile` (Novedades), `packages/types`, `packages/api-client`
- **Causa:** el `fetch` de Expo no admite partes `{ uri, name, type }` en `FormData` y lanza `Unsupported FormDataPart implementation`. Como no era una respuesta de la API, la app mostraba "No se pudo conectar con el servidor".
- **Cambios:**
  1. **Envío:** la foto va como `File` de `expo-file-system`, y `CreateIncidentReportPayload` deja de aceptar `{ uri, name, type }`.
  2. **Tamaño:** se reduce a un máximo de 1600 px en JPEG con `expo-image-manipulator`. Sin esto, una foto de cámara superaría el `upload_max_filesize` de 2 MB del PHP de desarrollo.
  3. **Diagnóstico:** en desarrollo, `requestErrorMessage` registra el error real cuando no viene de la API.
- **Verificación:** `pnpm typecheck`, lint, tests web y `expo export`. El envío real debe confirmarse en un dispositivo.

---

## FIX-030: Pañol, laboratorios y existencias en la solicitud móvil

- **Fecha:** 2026-11-09
- **Módulo:** `apps/mobile` (Solicitud de Préstamo), `TASKS/REQ-09`
- **Cambios:**
  1. **Pañol a solicitar:** campo nuevo y obligatorio; por defecto, el pañol del usuario si tiene uno.
  2. **Laboratorios:** salen de la API, solo salas y talleres del pañol elegido. Reemplazan al texto libre `room`.
  3. **Existencias:** el catálogo y el carrito muestran las del pañol elegido, sin permitir agregar más de lo disponible. La API sigue siendo quien valida al enviar.
  4. **Horario:** el bloque se envía como `start_time` y `end_time`, el formato de la API para clientes actuales.
- **Limitación:** al cambiar de pañol, un producto del carrito que no aparece en la búsqueda actual queda con "Existencias por confirmar"; si no alcanza, responde la API al enviar.
- **Verificación:** `pnpm typecheck`, lint y `expo export`. Móvil sin tests propios; confirmar en un dispositivo.

---

## FIX-031: Ubicación del informe de novedades

- **Fecha:** 2026-11-09
- **Módulo:** `apps/web`, `apps/mobile`, `packages/types`, `TASKS/REQ-13`, `ENDPOINTS.md`; la validación está en el backend
- **Cambios:** el selector ofrece salas, talleres y pañoles, sin bodegas (`INCIDENT_LOCATION_TYPES`), y pasa a llamarse "Laboratorio o pañol". El backend responde `422` si llega una bodega.
- **Verificación:** `pnpm typecheck`, lint, tests web y `expo export`. Los cambios de FIX-029 y FIX-030 ya se probaron manualmente en un dispositivo; este selector aún no.

---

## FIX-032: Nuevo flujo de compras — solicitud de compra (Fases 1 a 6, frontend)

- **Fecha:** 2026-11-10
- **Módulo:** `apps/web` (`features/solicitudes-compra`, `features/proveedores`, `features/ingresos-factura`), `packages/types`, `packages/api-client`; plan en `NUEVO-FLUJO-COMPRAS.md`
- **Cambios:**
  1. **Áreas de proveedor (Fase 1):** `Supplier.areas` (`informatica`, `diseno`, `telecomunicaciones`, `ciberseguridad`). El formulario pasa a RHF + Zod con multiselección de áreas obligatoria (≥1) y deja de editar `category` (en retiro). El listado suma la columna Áreas (aviso "Sin área" en proveedores viejos) y el filtro `area`.
  2. **Solicitudes (Fase 2):** rutas `/solicitudes-compra` (TanStack Table, filtros de estado, código y fechas) y `/solicitudes-compra/:id`, entrada "Solicitudes de compra" en el menú (`DIR-01` escribe; `AD-01` y `PAN-01` leen). Formulario de borrador con productos, cantidades y presupuesto; Aprobar, Editar y Cancelar con confirmación.
  3. **Envío por áreas (Fase 3):** diálogo con áreas, conteo de proveedores activos y vista previa de destinatarios sin duplicados; panel de proveedores contactados con estado del correo y "Reenviar fallidos".
  4. **Cotizaciones (Fase 4):** subida `multipart` (proveedor contactado, archivo PDF/imagen/Word/Excel, total y precio unitario por ítem), descarga autenticada, eliminación, comparador de totales y "Elegir" libre con mínimo 3.
  5. **OC (Fase 5):** subida del archivo y número de la OC (reserva el total elegido) y descarga.
  6. **Factura (Fase 6):** al subir una factura se puede indicar el código `SC-AAAA-NNNN` (`purchase_request_code`), con búsqueda de la solicitud; desde el detalle, "Registrar factura" abre `/ingresos-factura?solicitud=…`. Confirmar o anular una factura invalida las solicitudes.
- **Contrato:** alineado con `PurchaseRequestResource` del backend (`can_*`, `min_quotations`, `order` = `PurchaseResource` con `invoices`, `file_url`, envoltura `purchase_request` en `send`/`resend`/`quotations`). Las pantallas de `/cotizaciones` no se tocaron (se retiran en la Fase 7).
- **Realineación con el backend final:** `status_label`, `approver`, `email_status`, `order_number` y proveedor de la OC; `received_at` opcional y un precio por cada ítem al subir la cotización; aviso `facturada → con_oc`; el detalle de compra oculta "Cancelar" en OC de solicitud (el backend responde `422`) y "Registrar factura" usa `?solicitud=`; la subida de factura desde una OC vuelve a enviar `purchase_id`/`annual_budget_id`. Se corrigió la nota falsa "Facturas sin presupuesto ni compra" de `front-end.md`.
- **Prueba contra el backend real:** flujo solicitud → PATCH con `annual_budget_id` → aprobar → enviar → 3 cotizaciones → elegir → OC → detalle/listado, por el kernel HTTP real con token Sanctum, dentro de una transacción revertida (sin datos residuales). Las respuestas reales se pasaron por `normalizePurchaseRequest` y coinciden con los tipos; se confirmaron los `422` de cotización con precios incompletos y de `POST /api/purchases/{id}/cancel` sobre OC de solicitud.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm --filter @sgia/web test` en verde. Tests nuevos: `purchase-request-hooks.test.tsx`, `purchase-request-schemas.test.ts`, `quotations-panel.test.tsx`, `supplier-form-schema.test.ts` y casos de áreas en `proveedores-table.test.tsx`. Sin prueba manual contra el backend real todavía.

---

## FIX-033: Fase 7 del nuevo flujo de compras — cotizaciones en solo lectura

- **Fecha:** 2026-11-10
- **Módulo:** `apps/web` (`features/cotizaciones`, `features/compras`, `layouts/app-layout.tsx`, `features/auth/types/roles.ts`), `packages/api-client`, `packages/types`
- **Cambios:**
  1. `/cotizaciones` pasa a **Historial de cotizaciones** en solo lectura: lista y detalle sin acciones, con aviso y enlace a Solicitudes de compra. El menú la mueve al final del bloque de compras como "Historial cotizaciones" (icono `Archive`).
  2. Eliminados: `CotizacionFormDialog` (crear), `QuotationResponseDialog` (registrar respuesta), aceptar/rechazar del detalle, "Aprobar y generar orden de compra", `PurchaseFormDialog` + `purchase-form-schema` (crear compra desde cotización) y el parámetro `?cotizacion=` de `/compras`. `/compras` enlaza a "Nueva compra desde una solicitud" (solo `DIR-01`).
  3. api-client: fuera `createCotizacion`, `updateQuotationStatus`, `updateQuotationResponse`, `createPurchase` y sus hooks; tipos `CreateCotizacionPayload`, `QuotationResponsePayload` y `CreatePurchasePayload`; acciones `changeQuotationStatus`, `respondQuotation` y `createPurchase` de `ACTION_ROLES`. Tests eliminados con ellos: `cotizacion-hooks.test.tsx`, `cotizacion-form.test.tsx` y `purchase-form-schema.test.ts`.
  4. El frontend solo llama `GET /api/quotations` y `GET /api/quotations/{id}` del flujo antiguo. `NUEVO-FLUJO-COMPRAS.md` se copió del backend conservando los checkboxes Front.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm --filter @sgia/web test` en verde.

---

## FIX-034: Solapamiento de bloques en el sidebar encogido

- **Fecha:** 2026-11-11
- **Módulo:** Layout / Sidebar colapsado (`apps/web`)
- **Archivos Modificados:**
  - [`apps/web/src/layouts/app-layout.tsx`](apps/web/src/layouts/app-layout.tsx)
  - [`apps/web/src/index.css`](apps/web/src/index.css)
- **Causa:**
  1. Los íconos de los bloques superior (logo / expandir) e inferior (usuario, ajustes, tema, cerrar sesión) usan `.gnav-item`, pero su tamaño de 36px solo se aplicaba dentro de `.gnav[data-orientation="vertical"]`; fuera de la barra de módulos quedaban sin tamaño y pegados entre sí.
  2. La barra de módulos se centraba con `justify-center` dentro de un contenedor con scroll: si no cabía en la altura de la ventana, desbordaba por arriba y abajo y quedaba recortada encima de los otros bloques.
- **Solución:**
  1. Clase `rail-collapsed` en el `aside` encogido con variables `--rail-item` (36px) y `--rail-gap` (4px); en ventanas de hasta 940px de alto bajan a 32px / 2px. Todos los `.gnav-item` del sidebar encogido usan ese tamaño.
  2. `gap-2` entre bloques y `shrink-0` en los bloques superior e inferior.
  3. La barra de módulos se centra con `my-auto` y tiene `max-h-full overflow-y-auto`: si no cabe, el scroll ocurre dentro de la barra y conserva sus bordes redondeados.
- **Verificación:** `pnpm typecheck` y `pnpm --filter @sgia/web test` (73 archivos, 403 tests) en verde; revisión visual con Chromium headless a 620, 900 y 1080px de alto.

---

## FIX-035: El sidebar ocultaba el bloque de usuario con muchos módulos

- **Fecha:** 2026-11-11
- **Módulo:** Layout / Sidebar expandido y encogido (`apps/web`)
- **Archivos Modificados:**
  - [`apps/web/src/layouts/app-layout.tsx`](apps/web/src/layouts/app-layout.tsx)
  - [`apps/web/src/layouts/use-scroll-fade.ts`](apps/web/src/layouts/use-scroll-fade.ts) (nuevo)
  - [`apps/web/src/index.css`](apps/web/src/index.css)
  - Tests: [`app-layout.test.tsx`](apps/web/src/layouts/app-layout.test.tsx), [`use-scroll-fade.test.tsx`](apps/web/src/layouts/use-scroll-fade.test.tsx) (nuevo)
- **Causa:**
  1. Sidebar expandido: la lista de módulos no tenía scroll. Con los 19 módulos del administrador y ventanas de 768px de alto o menos, empujaba el bloque de usuario (nombre, ajustes, cerrar sesión, tema) fuera de la pantalla, porque el `aside` recorta con `overflow-hidden`.
  2. Sidebar encogido: la clase `no-scrollbar` no estaba definida, así que aparecía una barra de scroll nativa (vertical y horizontal) dentro del riel de 48px y descentraba los íconos.
- **Solución:**
  1. Límite de la lista: ocupa solo el alto libre entre la cabecera y el bloque de usuario (`flex-1 min-h-0`). El bloque de usuario lleva `shrink-0`, nunca se encoge y queda fuera del área con scroll. Lo que no cabe se ve con scroll dentro de la lista, y los enlaces llevan `shrink-0` para no aplastarse.
  2. Clase `.sidebar-scroll` (expandido) con scrollbar fina. En el modo encogido el `bar-well` recorta y la `.gnav` interna hace scroll sin scrollbar, con los bordes redondeados intactos.
  3. Hook `useScrollFade`: marca `data-fade-top` / `data-fade-bottom` para difuminar el borde por donde queda contenido oculto (indica que hay más opciones) y desplaza el módulo activo hasta dejarlo visible.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm --filter @sgia/web test` (74 archivos, 408 tests) en verde. Revisión visual con Chromium headless como AD-01 a 560, 620, 768, 900 y 1080px de alto, expandido y encogido, con la ruta activa al inicio y al final de la lista (`/auditoria`).

---

## FIX-036: Tipografía de títulos y cabeceras distinta entre vistas

- **Fecha:** 2026-11-11
- **Módulo:** Todas las vistas de `apps/web`
- **Archivos Modificados:**
  - Nuevos: `apps/web/src/components/ui/typography.ts`, `page-heading.tsx`, `section-title.tsx`, `section-label.tsx`
  - Las 26 páginas de `features/*/pages` y los paneles, sheets y tablas con títulos propios
  - `.claude/skills/sgia-design/SKILL.md` (escala tipográfica)
- **Causa:** cada vista escribía a mano las clases de sus títulos. Desvíos encontrados: `h1` en `text-lg` (cola de préstamos), en `font-mono` o sin icono; subtítulo `text-xs sm:text-sm` (equipos); cabecera de página con borde inferior solo en 4 vistas; títulos de sección en `font-bold` o `font-semibold`; rótulos en mayúsculas con 5 combinaciones de color, `font-mono` y tamaño de icono; 12 variantes de cabecera de tabla (`text-[10px]`/`[11px]`, con y sin mono).
- **Solución:** escala única (`PageHeading`, `SectionTitle`, `SectionLabel`, `TABLE_HEAD_CLASS`) aplicada a todas las vistas. Cabecera de página sin borde inferior y con el mismo layout. La cola de préstamos pierde la miga de pan (ninguna otra vista la tenía) y gana icono.
- **Texto de los títulos:** todos en mayúscula inicial tipo oración ("Órdenes de compra", no "Órdenes de Compra"); 12 títulos de página y 4 de sección ajustados. Inventario gana subtítulo (era la única vista sin él).
- **No incluido:** etiquetas de formulario y el peso de cada `<th>`.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm --filter @sgia/web test` (74 archivos, 412 tests) en verde. Sin revisión visual en navegador.

---

## FIX-037: Discrepancias de diseño entre vistas (campos, tablas, tarjetas, botones, textos)

- **Fecha:** 2026-11-11
- **Módulo:** Todas las vistas de `apps/web` (137 archivos; solo clases y textos, sin lógica)
- **Archivos nuevos:** `apps/web/src/components/ui/form-control.ts`; constantes nuevas en `typography.ts` (`FIELD_LABEL_CLASS`, `CODE_CHIP_CLASS`, `STATE_TEXT_CLASS`).
- **Solución, por discrepancia:**
  1. Títulos de panel lateral: `SheetTitle` sin overrides (había `text-lg`, bold, semibold).
  2. Tablas: dos densidades (`px-4 py-2.5` en listados, `px-3 py-2` en tablas internas) aplicadas a 186 celdas de 28 tablas; `<th>` en `font-medium`.
  3. Etiquetas de campo: una sola clase (antes 9 copias y 5 estilos sueltos), sin `font-mono`.
  4. Campos: 36 definiciones reducidas a `FORM_CONTROL_CLASS` y `FILTER_CONTROL_CLASS`.
  5. Botones: fuera `text-xs` y alturas por `className`; el dashboard pierde sus botones celeste y verde (CTA monocromo, como pide el skill).
  6. Tarjetas: `rounded-md` + `shadow-xs` (incluido `Card`).
  7. Raíz de página: `gap-4` en todas.
  8. Pastillas a mano → `Badge`; chips de código → `CODE_CHIP_CLASS`.
  9. Texto micro: `text-[10px]` y `[9px]` → `text-[11px]` (67 usos).
  10. `Loader2` a `h-4 w-4`; 68 mensajes de carga y vacío con `STATE_TEXT_CLASS` (sin mono).
  11. Textos de interfaz en mayúscula tipo oración (138 textos: botones, menú, modales, estados). Se conservan nombres propios, siglas, nombres de paletas y la marca del login.
- **No incluido:** botones `<button>` con estilo dinámico (pestañas, chips de filtro, cabeceras ordenables), campos compactos `h-7` dentro de tablas y la app móvil.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm --filter @sgia/web test` (74 archivos, 412 tests) en verde. Sin revisión visual en navegador.

---

## FIX-038: Las alertas de stock no coincidían con el inventario

- **Fecha:** 2026-11-11
- **Módulo:** Alertas de stock (REQ-06): campana y bandeja `/alertas` (`apps/web`) y backend
- **Archivos Modificados:**
  - Backend: `app/Services/StockAlertService.php`, `app/Http/Controllers/Api/StockAlertController.php`, `tests/Feature/StockAlertTest.php`
  - Front: `notification-bell.tsx`, `alertas-stock-page.tsx`, `packages/types/src/producto.ts`, `packages/api-client/src/services/products.ts`, test nuevo `stock-alert-counts.test.tsx`
- **Causa:**
  1. La tabla `stock_alerts` guardaba una foto del stock del momento del aviso y solo se actualizaba cuando un movimiento pasaba por `checkStock`. Con la BD local: 5 críticas guardadas frente a 12 reales, 9 alertas con cifras viejas, 4 productos con dos alertas abiertas y 9 productos en crítico sin alerta.
  2. Al pasar de crítico a advertencia (o al revés) la alerta anterior quedaba abierta junto a la nueva.
  3. La campana contaba las críticas solo entre las 5 alertas que lista, y la cinta de la bandeja entre las 100 primeras.
- **Solución:**
  1. `StockAlertService::reconcile()` iguala las alertas abiertas al inventario antes de cada listado: una por producto activo en umbral, con tipo y cifras actuales; cierra las repuestas, duplicadas o de productos inactivos; abre las que faltan.
  2. `GET /api/alerts/critical-stock` devuelve `counts` con los totales reales; campana y cinta los usan.
  3. Una alerta atendida a mano no reaparece hasta que cambie el stock del producto.
- **Verificación:** backend 585 tests; `pnpm typecheck` y `pnpm --filter @sgia/web test` (75 archivos, 414 tests) en verde. BD local tras sincronizar: 12 críticas y 9 advertencias, igual que el inventario.

---

## FIX-039: Encabezado de la campana apretado y stock de las alertas siempre en 0

- **Fecha:** 2026-11-11
- **Módulo:** Alertas de stock: campana y tabla de `/alertas` (`apps/web`)
- **Archivos Modificados:** `notification-bell.tsx`, `alertas-table.tsx`, `packages/types/src/producto.ts`
- **Causa:**
  1. El encabezado ponía "N activas" y "N crítica(s)" en una sola fila de 320px junto al título: los textos se partían en dos líneas y quedaban pegados.
  2. La campana y la tabla leían `alert.stock`, pero la API envía `current_stock`: el stock mostrado era siempre 0.
- **Solución:**
  1. Encabezado en dos filas: título y total a la derecha; debajo, un `Badge` por severidad ("12 críticas", "9 advertencias") con separación y sin salto de línea.
  2. Se lee `current_stock` (tipo `CriticalStockAlert`).
- **Verificación:** `pnpm typecheck`, `pnpm lint` y tests (75 archivos, 414) en verde. Captura con Chromium headless contra el servidor local, en tema claro y oscuro.


## FEAT-040: Crear solicitudes de compra desde las alertas de stock

- **Fecha:** 2026-11-12
- **Módulo:** `/alertas` (`apps/web`), solicitudes de compra
- **Archivos Modificados:** `alertas-stock-page.tsx`, `alertas-table.tsx`, `purchase-request-form-dialog.tsx` (`initialItems`/`initialNotes`), `packages/types/src/producto.ts`
- **Qué hace:** `DIR-01` (único rol que crea solicitudes) elige varias alertas y abre el formulario de solicitud con los productos precargados (cantidad sugerida = `stock_minimo − stock`, mínimo 1, editable). Al guardar va al detalle de la solicitud. El ícono del carrito de cada fila crea una solicitud solo para ese producto.
- **Ya solicitado:** la API envía `open_purchase_request`; la columna "Solicitud" muestra el código con su estado y la casilla queda bloqueada. La selección se conserva al cambiar de página.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y vitest de `features/alertas` en verde (nuevo `alertas-solicitud-compra.test.tsx`).

## FEAT-041: Historial de cotizaciones con código, OC asociada y buscador

- **Fecha:** 2026-11-12
- **Módulo:** `/cotizaciones` (`apps/web`), `QuotationController`/`QuotationResource` (backend)
- **Qué hace:** cada fila muestra el código de la cotización (antes `#id`) y, si se convirtió, "→ OC <código>". Buscador por código de cotización u OC (servidor, con espera de 300 ms). `GET /api/quotations` trae `purchase_code` y `search` también filtra por el código de la OC.
- **Archivos:** `cotizaciones-page.tsx`, `cotizacion-detail-sheet.tsx`, `packages/types/src/cotizacion.ts`, `services/quotations.ts`.
- **Verificación:** backend 587 tests y pint; front typecheck, lint y vitest de `features/cotizaciones`.

## FIX-042: Detalles hallados en la prueba en navegador del flujo de compras

- **Fecha:** 2026-11-12
- **Módulo:** solicitudes de compra, ingresos de factura, trazabilidad de OC (`apps/web`, `packages/api-client`, `packages/types`)
- **Problemas y solución:**
  1. La trazabilidad de una OC decía "Sin cotizaciones asociadas" aunque naciera de una solicitud: ahora muestra el código `SC-…` (enlace) y las cotizaciones subidas, con la elegida marcada (`PurchaseTrace.purchase_request.quotations`).
  2. En el borrador de factura ligado por código de solicitud, el selector de OC mostraba "Detectar automáticamente": la OC ya ligada no venía en `linkable`. Se agrega como opción con su código (`normalizeInvoiceIntake` ahora conserva `purchase`).
  3. El presupuesto de una solicitud se leía "Carrera #4 · 2026": el backend ahora envía la carrera del presupuesto.
  4. Fecha de recepción de una cotización: el máximo usaba el día UTC (de noche permitía mañana); ahora `todayIso()` local.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y vitest (76 archivos, 420) en verde; backend 587 tests y pint. Recorrido completo en Chrome headless (ver `NUEVO-FLUJO-COMPRAS.md`, Fase 7).

---

## FIX: Plantillas de dashboard con nombre y límite de 9 gráficos (REQ-15)

- **Fecha:** 2026-11-13
- **Módulo:** Dashboards (`apps/web`, `packages/api-client`, `packages/types`) + backend (`dashboard_templates`)
- **Cambio:** el usuario crea plantillas con nombre (`/api/me/dashboard-templates`) y agrega gráficos a cada una (`dashboard_template_id`); el panel principal sigue existiendo. Límite por plantilla y por panel principal: 9 (antes 5 por usuario). Barra de pestañas en `dashboard-template-bar.tsx`, diálogo de nombre en `dashboard-template-form-dialog.tsx`; `useMyPanel(templateId)` acota gráficos y reordenamiento a la plantilla. También: botón de ojo para ampliar cada gráfico en un pop-up (`chart-expand-button.tsx`).
- **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm --filter @sgia/web test` en verde (422 tests); backend `php artisan test` en verde.

---

## FIX: Código maestro y descripción de categoría de Oracle en productos

- **Fecha:** 2026-11-15
- **Módulo:** Inventario e ingresos de factura (`apps/web`, `packages/api-client`, `packages/types`) + backend (`oracle_categories`, `products.master_code`, `products.oracle_category_id`)
- **Cambio:** los productos tienen dos campos opcionales del maestro de artículos de Oracle (`Maestro Alumnos.xlsx`):
  1. **Código maestro** (`master_code`, columna `Art`, p. ej. `OF33075`): único, máx. 30, se guarda en mayúsculas.
  2. **Descripción de categoría** (`oracle_category_id`): catálogo con las 62 del Excel. El selector `OracleCategorySelect` permite elegir una, dejarla vacía o "+ Agregar nueva…" (`POST /api/oracle-categories`), que queda seleccionada.
  - Ambos en el alta/edición (`producto-form-dialog.tsx`, sección "Maestro Oracle (opcional)") y en el alta rápida desde factura (`quick-product-dialog.tsx`); al editar, vaciar el campo los borra (`null`). La ficha (`producto-detail-dialog.tsx`) los muestra si tienen valor. La búsqueda de productos también encuentra por código maestro.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm --filter @sgia/web test` en verde (428 tests); backend `php artisan test` (601), `pint --dirty` y `composer analyse` en verde.


---

## FIX: Modales estandarizados y sin cortes

- **Fecha:** 2026-11-15
- **Módulo:** todos los modales y paneles laterales de `apps/web` (`components/ui/dialog.tsx`, `confirm-dialog.tsx`, `sheet.tsx` y 31 modales)
- **Problema:** cada modal definía su propio ancho, alto y pie; la mayoría no limitaba el alto, así que un formulario más alto que la pantalla quedaba cortado arriba y abajo sin poder alcanzar los botones. Dos confirmaciones usaban el `confirm()` nativo del navegador y la revisión de factura se cortaba por la derecha en móvil.
- **Solución:**
  1. `Dialog` limitado al alto de la pantalla, con cabecera fija, cuerpo con scroll y tamaños con nombre (`sm`, `md`, `lg`, `xl`, `2xl`).
  2. `DialogFooter`: pie de acciones único, pegado abajo aunque el cuerpo haga scroll.
  3. Los 31 modales (más `ConfirmDialog`) usan `size`, raíz `flex flex-col gap-4`, el mismo orden y tamaño de botones y grillas de una columna en móvil.
  4. Eliminar ubicación / cajón con `ConfirmDialog`. `SheetContent` hace scroll por defecto.
  5. Estándar documentado en `.claude/skills/sgia-design/SKILL.md` (§D2).
  6. Tablas de Estudiantes, Pañoles, Auditoría, Inventario y Presupuestos dentro de `relative overflow-x-auto`: el `sr-only` de sus cabeceras (`position: absolute`) escapaba del contenedor y ensanchaba la página a 759-834px en un celular de 390px, lo que dejaba los modales fuera de la pantalla.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y vitest (78 archivos, 428 tests) en verde. Auditoría con Chromium headless contra la API local: 50 escenarios (40 modales y 10 paneles laterales) abiertos con datos reales en 1366×768, 1280×600, 390×844 y 1920×1080 = 200 mediciones, 0 problemas. En cada una se midió que el modal cabe en la pantalla, que el pie queda visible y pegado abajo (sin contenido asomando) y que ningún elemento se sale por los lados ni queda cortado sin scroll.
- **Pendiente detectado (fuera de este cambio):** la página Equipos llama a `GET /api/equipment`, que no existe en el backend (404), así que siempre muestra 0 equipos. Sus modales se verificaron simulando esa respuesta.

---

## FIX: Carrito tachado en alertas con solicitud de compra en proceso

- **Fecha:** 2026-11-16
- **Módulo:** Alertas de stock (`apps/web/src/features/alertas/components/alertas-table.tsx`)
- **Cambio:** una alerta cuyo producto ya tiene una solicitud de compra abierta mostraba solo «Resolver»; el carrito desaparecía. Ahora conserva el carrito, tachado y en gris, como indicador (no es un botón): al pasar el mouse dice «Solicitud de compra SC-… en proceso» y un lector de pantalla lo anuncia igual. Mismo tamaño que el botón del carrito (32×32), así «Resolver» queda alineado en todas las filas.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y vitest (78 archivos, 429 tests) en verde; test nuevo en `alertas-solicitud-compra.test.tsx`. Revisado en Chromium como DIR-01 contra la API local: las alertas con SC-2026-0002 y SC-2026-0003 muestran el carrito tachado y el resto el carrito normal.

---

## FEAT: Códigos de ubicación, etiqueta de cajón y devolución con escaneo

- **Fecha:** 2026-11-16
- **Módulo:** Ubicaciones y mostrador de préstamos (`apps/web`, `packages/api-client`, `packages/types`) + backend. Plan y contrato: `BackEnd-SGIA/docs/codigos-ubicacion.md`.
- **Cambio:**
  1. Cada sala tiene un código corto e inmutable (`L206`, `PCENTRAL`), sugerido desde el nombre al crearla. El código del cajón es `{sala}-{cajón}` (`L206-RACK-R1`), con vista previa al crearlo, y reemplaza al `EST-…` aleatorio.
  2. Botón «Imprimir etiqueta» por cajón (PDF 50x30 mm).
  3. Devolución en el mostrador escaneando cada unidad o insumo y luego el cajón donde se guarda: la unidad queda en ese cajón; el insumo debe ir a su cajón registrado; dañado con detalle, extraviado sin escanear, deshacer y devolución parcial.
- **Bugs encontrados en la prueba de punta a punta y corregidos:** la pestaña Devolución pedía `status=activo` (la API responde `422`) y su lista quedaba siempre vacía; y la regla «el cajón debe ser del pañol del préstamo» bloqueaba insumos con cajón en otro pañol (ahora vale solo para unidades).
- **Verificación:** `pnpm typecheck`, `pnpm lint` y vitest (81 archivos, 469 tests) en verde; backend 628 tests, pint y Larastan. Recorrido en Chromium contra la API local: alta de sala con código sugerido, vista previa del cajón, códigos y etiquetas visibles, y devolución de `REM-2026-HOFDSK` en dos rondas (unidad movida de cajón, unidad dañada, cajón de otro pañol y cajón equivocado rechazados, insumo con cajón en otro pañol devuelto).

---

## FIX-043: Portada `/inicio` común a todos los roles

- **Fecha:** 2026-11-16
- **Módulo:** Portada (`apps/web/src/features/inicio`)
- **Qué cambia:** nueva página de inicio, aparte del layout con sidebar, abierta a AD-01, DIR-01, PAN-01 y PRO-01. Basada en una referencia de landing (titular grande, panel oscuro en diagonal, ilustración central, tarjeta punteada con carrusel). Las fotos de la referencia se reemplazaron por ilustraciones SVG propias del pañol: bandeja con multímetro, placa de desarrollo, cable USB, resistencias y destornilladores; LED, chip y tuerca flotando; trama de iconos de TI (Lucide) en el panel oscuro.
- **Contenido por rol** (`lib/inicio-content.ts`): titular, descripción, acción principal (PAN-01 → mostrador, PRO-01 → catálogo, DIR-01 → panel, AD-01 → usuarios) y recomendación. Los accesos rápidos y el menú "Módulos" se filtran con `canAccessRoute`, así nunca ofrecen una ruta prohibida.
- **Enrutado:** `ROUTE_PERMISSIONS['/inicio']` con los cuatro roles; ruta dentro de `RequireAuth` pero fuera de `AppLayout`; entrada "Portada" (icono `House`) al inicio del menú lateral. No cambia la ruta por defecto de cada rol después del login.
- **Diseño:** CTA principal monocromo; ámbar solo como acento decorativo; rojo solo en la micro-etiqueta de sede. Modo claro y oscuro; en móvil el panel oscuro pasa a tarjeta redondeada bajo el texto.
- **Verificación:** `inicio-page.test.tsx` (6 tests); `pnpm typecheck` 5/5; `pnpm --filter @sgia/web test` 82 archivos, 475 tests. Revisado en navegador (1440×900 claro/oscuro y 390×844).

---

## FEAT-044: Módulo Compras (hub y menú desplegable)

- **Fecha:** 2026-11-16
- **Módulo:** `apps/web` (`features/compras`, `layouts`, `app.tsx`, `auth/types/roles.ts`)
- **Qué hace:** la barra lateral muestra una sola entrada «Compras» con un desplegable (solicitudes, órdenes, facturas, presupuestos, proveedores, historial de cotizaciones) que se abre solo al estar en una de sus páginas; en el riel encogido solo aparece el icono de Compras. La página `/compras` muestra las 5 etapas del flujo con cuántas solicitudes esperan en cada una (enlazan a la lista filtrada por `?status=`) y los módulos que permite el rol.
- **Rutas nuevas:** `/compras/solicitudes[/:id]`, `/compras/ordenes[/:id/trazabilidad]`, `/compras/facturas`, `/compras/presupuestos`, `/compras/proveedores`, `/compras/cotizaciones`. Las anteriores (`/solicitudes-compra`, `/ingresos-factura`, `/presupuestos`, `/proveedores`, `/cotizaciones`, `/compras/:id/trazabilidad`) redirigen conservando la query. Sin cambios en la API.
- **Permisos:** `rolesForRoute` ahora usa el prefijo más largo (antes el primero en orden), para que `/compras` no dé acceso a PAN-01 a las subpáginas de DIR-01/AD-01.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y vitest en verde (un test de la cola de préstamos falla de forma intermitente con la suite completa y pasa aislado). Recorrido en Chrome contra la API local como DIR-01 y PAN-01: hub con contadores, desplegable, filtro por etapa y redirección de `/ingresos-factura?ingreso=1`.

---

## FEAT-045: Inicio con pendientes reales dentro del layout

- **Fecha:** 2026-11-16
- **Módulo:** `apps/web` (`features/inicio`, `components/ui/module-grid.tsx`, `features/compras`, `auth/types/roles.ts`, `layouts`), `packages/types`, `packages/api-client`
- **Qué cambia respecto de FIX-043:** `/inicio` pasa a estar dentro del layout con sidebar y es a donde llega cada rol al iniciar sesión (`ROLE_DEFAULT_PATH`). En el menú, «Portada» se reemplaza por «Inicio» y el panel de `/` se llama «Analítica». Se quitan la cabecera propia, el carrusel, la recomendación fija, el panel diagonal y la tarjeta de presentación del rol (con la ilustración): la página parte con el saludo y los pendientes, con el estilo del sistema.
- **«Lo que te toca hoy» con datos reales:** DIR-01 ve las 5 etapas de compras (`PurchaseFlowSteps`, compartido con el hub), stock crítico y préstamos atrasados; PAN-01 la cola por despachar, atrasados y stock crítico; AD-01 atrasados, stock crítico y la actividad reciente de la auditoría; PRO-01 sus solicitudes en revisión, listas para retirar y atrasadas. Cada tarjeta enlaza a la pantalla donde se atiende.
- **Accesos:** grilla `ModuleGrid` (la misma de «Módulos» en Compras).
- **Contrato:** `LoanParams.atrasado` envía `atrasado=1` a `GET /api/loans` (filtro ya existente en la API). La auditoría reconoce `purchase_request.*` (creada, cambio de estado, cotización elegida) y el tipo `purchase_request`, que el backend ya registraba.
- **Verificación:** `pnpm typecheck`, `pnpm lint` y vitest (83 archivos, 479 tests) en verde. Recorrido en Chrome contra la API local con los cuatro roles: todos llegan a `/inicio` y ven sus contadores reales.
- **Pendiente conocido (previo):** la campana de notificaciones pide `/alerts/critical-stock` también para PRO-01 y recibe `403`.

---

## Rediseño «Pañol» (rama `feature/rediseno-paleta`, experimental)

- **Fecha:** 2026-11-16
- **Módulo:** `apps/web` (`index.css`, `index.html`, `components/ui`, `layouts/app-layout.tsx`, `features/dashboard/lib/chart-format.ts`, 33 vistas sin `uppercase`), reglas en `AGENTS.md`, `CLAUDE.md` y skill `sgia-design`.
- **Qué cambia:** paleta burdeo `#490b1a` / navy `#142841` / slate `#798da6` / crema `#e5ded2`. La escala `zinc` de Tailwind se redefine en `@theme` como neutros fríos de slate a navy, así que las vistas se recolorean sin tocarlas. Menú lateral navy en ambos temas (`aside.dark`) con el ítem activo como etiqueta crema. CTA burdeo (rosa en oscuro). Schibsted Grotesk en toda la interfaz; `font-mono` pasa a ser la misma fuente con cifras tabulares y Geist Mono (`font-code`) queda solo en los chips de código, que se ven como etiqueta crema. Rótulos y cabeceras en tipo oración. Radios 12/8/6 px por jerarquía, tarjetas sin sombra. Gráficos con paleta propia.
- **Fuera de alcance:** app móvil y `packages/design-tokens` (sin cambios), portada `/inicio`.
- **Verificación:** typecheck, lint y vitest en verde; capturas en Chrome contra la API local (inventario, compras, dashboard, login) en claro y oscuro.

## FEAT-043: Notificaciones push en la app móvil

- **Fecha:** 2026-11-12
- **Módulo:** `apps/mobile` (`features/notifications`), `packages/api-client` (`services/devices.ts`)
- **Qué hace:** al iniciar sesión la app pide permiso, obtiene el token de Expo y lo registra con `POST /api/devices`; al cerrar sesión lo elimina con `DELETE /api/devices/{id}` antes de revocar el token. Con la app abierta el aviso también se muestra. Al tocar un aviso de préstamo (`loan_status`, vencimientos) abre "Mis Préstamos".
- **Archivos:** `features/notifications/push.ts`, `use-push-notifications.ts`, `app/(app)/_layout.tsx`, `features/auth/auth-context.tsx`, `app.json` (plugin `expo-notifications`), `services/devices.ts`.
- **Requisitos para probarlo en un teléfono:** `eas init` (escribe `extra.eas.projectId` en `app.json`; sin él la app avisa por consola y no registra nada), un **development build** (`eas build --profile development`; Expo Go en Android no entrega tokens de push) y, en Android, credenciales FCM cargadas en EAS. En el backend, `php artisan queue:work` si la cola no es `sync`.
- **Límite conocido:** si la sesión se cierra sola (token vencido o revocado), el dispositivo sigue registrado hasta el próximo inicio de sesión en ese teléfono.
- **Verificación:** `pnpm typecheck`, `pnpm lint`, vitest (`devices-api.test.ts`) y `expo export --platform android` en verde. **No probado en un dispositivo físico.**

## FIX-044: Accesibilidad rescatada de `feature/reestilacion`

- **Fecha:** 2026-11-18
- **Módulo:** `apps/web`
- **Qué cambia:** del rediseño anterior (rama `feature/reestilacion`, 05-11) se trae solo lo que no depende de la paleta: foco visible global, `prefers-reduced-motion`, enlace «Saltar al contenido», `theme-color` con los fondos «Pañol», `overscroll-behavior` en modales, `touch-action: manipulation`, sin `transition-all`, puntos suspensivos tipográficos, `aria-hidden` en 473 íconos de lucide, N° de factura sin corrector ni autocompletado y dimensiones en la vista previa de la factura.
- **Descartado:** tokens y contraste de la paleta vieja (fases 2, 5a, 6 y el fix de sede: los reemplaza la paleta «Pañol»), pantallas del flujo de compras antiguo (fase 4), extracción de `LoanDetailSheet` (5b) y el encabezado `PageEyebrow`.
- **Verificación:** typecheck, lint y vitest (481 tests) en verde.

## FIX-045: Fallos vistos en el recorrido por navegador (préstamos, mostrador, campana, inventario, foco)

- **Fecha:** 2026-11-18
- **Módulo:** `packages/api-client` (`services/loans.ts`), `apps/web` (préstamos, layout, inventario, `index.css`)
- **Qué cambia:**
  - Estados de préstamo: el web pedía `status=activo|atrasado|devuelto`, que el backend no acepta (422; contadores en 0). `setLoanStatusQuery()` los traduce a los filtros reales (`activo` → `status=procesado&devuelto=0`, `devuelto` → `devuelto=1`, `atrasado` → `atrasado=1`) y corrige los alias `preparado`, `procesada`, `entregado` y `rechazada`. Vale para el historial, el menú de préstamos y la exportación.
  - Mostrador: se quita `useUsers({ role: 'PRO-01' })` (403 para PAN-01, y los usuarios no traen RUN, así que el autocompletado nunca funcionó).
  - La campana de alertas solo se monta para los roles con acceso a `/alertas` (PRO-01 recibía 403).
  - Inventario: «bajo mínimo» usa el total del servidor (`critical_only`), no solo la página cargada.
  - `select:focus-visible` con contorno fuera de `@layer` (lo anulaba `focus:outline-none`).
- **Verificación:** typecheck, lint y vitest (484) en verde; recorrido en Chromium como PAN-01 y PRO-01 sin errores de API.

## FIX-046: `/equipos` leía rutas que el backend no tiene

- **Fecha:** 2026-11-18
- **Módulo:** `packages/api-client` (`services/equipments.ts`), `apps/web` (`features/equipos`)
- **Qué cambia:**
  - `fetchEquipos()` y `fetchEquipo()` pedían `GET /api/equipment` y `/api/equipment/{id}/specs` (404). Ahora leen `GET /api/products?type=equipo` y `GET /api/products/{id}` y los adaptan a `Equipo` (código maestro, categoría Oracle, sala · cajón, estado operativo).
  - La edición de especificaciones queda oculta (`SPECS_API_READY = false`) hasta que el backend exponga `PUT /api/equipment/{id}/specs` (sigue en «Endpoints pendientes»). Su prueba queda en `it.skip`.
  - Sin datos de specs, la vida útil y el manual se muestran como pendientes.
- **Verificación:** typecheck, lint y vitest (484 + 1 omitida) en verde.

## FEAT-047: Recorte del administrador, monitoreo de seguridad, estudiantes sin borrado y esquemas de carga

- **Fecha:** 2026-11-18
- **Módulo:** `packages/types` (`monitoreo.ts`, `estudiante.ts`, `auditoria.ts`), `packages/api-client` (`services|hooks/monitoring.ts`, `students.ts`), `apps/web` (roles, layout, inicio, estudiantes, `features/monitoreo`, `components/ui/skeleton*`)
- **Qué cambia:**
  - `AD-01` solo administra el sistema: Inicio, Usuarios, Pañoles, Auditoría y **Monitoreo** (`roles.ts`, espejo del backend). Sus tareas de inicio pasan a «Estado del sistema» y «Accesos rechazados». Se quitó el filtro por pañol de la cola (era solo de `AD-01`).
  - **`/monitoreo`:** estado de base de datos, archivos y cola; intentos de conexión por hora (24 h / 7 días) con cuentas de 5 o más fallos e IP con más rechazos; últimos intentos rechazados; cambios sensibles de cuentas (auditoría `user.*`); sesiones activas con «Cerrar sesión» (confirmación, queda en auditoría). Se refresca solo cada 30-60 s.
  - **Estudiantes:** ya no se borran. Menú «Desactivar»/«Activar» (`PATCH /students/{id}/status`), filtro Activos/Desactivados/Todos y pastilla «Desactivado». En el mostrador, un RUT de estudiante desactivado avisa y no se puede elegir.
  - **Esquemas de carga** (`Skeleton`, `SkeletonRows`, `SkeletonList`): reemplazan los «Cargando…» de unas 35 vistas (listados, tablas, dashboard, detalles y paneles). Conservan el texto para lectores de pantalla (`role="status"`) y respetan «reducir movimiento» (`motion-safe:animate-pulse`).
- **Verificación:** typecheck, lint y vitest (490 + 1 omitida). Recorrido en Chrome headless (admin y pañol, claro/oscuro, 390/768/1024/1440 px): sin errores de API; el texto `sr-only` de tablas con scroll ensanchaba la página (se agregó `relative`).
- **Pendiente visto:** en el teléfono el menú lateral no se oculta (ocupa 256 px en todas las pantallas); es anterior a este cambio.

---

## FEAT-048: Rediseño «Trazo» del panel web (fases 1 a 8)

- **Fecha:** 2026-11-19
- **Módulo:** `apps/web`, `packages/design-tokens`, `.claude/skills/sgia-design`
- **Qué cambia:**
  - Tokens cálidos (papel/grafito), burdeo como único acento, Geist y Geist Mono alojadas; fuera las paletas alternativas, Schibsted Grotesk, IBM Plex y Sora.
  - Componentes base nuevos (`Kbd`, `CellGrid`, `Metric`, `EmptyState`, `ErrorState`, `PageHeader`, tablas con barra integrada y filas móviles); `Dialog` y `Sheet` responsivos.
  - Layouts sidebar y header desde `nav-config.ts`, cajón bajo 1024px, buscador `Ctrl K`, atajos `?`, migas y rutas diferidas.
  - Inicio por rol; todas las pantallas migradas a `PageHeading` + `Metric` + `DataTable`; tema único de gráficos (`chart-theme.ts`).
  - Fase 7: recorrido con sesión AD-01, PAN-01, DIR-01 y PRO-01 a 320, 390, 768, 1024 y 1440 px: sin scroll horizontal, un h1 por pantalla, 44px con puntero táctil. Se nombraron los botones de paginación y limpiar búsqueda del historial de préstamos.
  - Rendimiento (build de producción, login): sin FAIL; JS inicial 253 KiB gzip (WARN).
  - `sgia-design/SKILL.md` y `CLAUDE.md` reescritos con el sistema nuevo.
- **Verificación:** typecheck web y vitest (508 + 1 omitida) en verde.

---

## FIX-047: Ctrl K en ancho angosto, catálogo del profesor, búsqueda de Inicio y pañolero sin Compras

- **Fecha:** 2026-11-20
- **Módulo:** Layouts, Inicio y Compras (`apps/web`)
- **Cambios:**
  - `Kbd`/`SearchButton`: `Ctrl K` se veía bajo `sm` (la base `pointer-fine:inline-flex` pisaba el `hidden`); ahora `max-sm:pointer-fine:hidden` y `whitespace-nowrap`.
  - `CatalogPanel`: el `TableSearch` (`sm:flex-1`) se estiraba en la columna y dejaba icono y `/` bajo el campo; se pasa `sm:flex-none`.
  - `CatalogSearch` (Inicio del profesor): ya no navega con el campo vacío (mensaje «Escribe qué necesitas antes de buscar.», espacios cuentan como vacío) y muestra hasta 5 sugerencias de productos activos al escribir (`useProducts`, 250 ms).
  - Pañolero (`PAN-01`) sin ningún acceso a Compras: se quitó de `/compras`, `/compras/solicitudes` y `/compras/ordenes` en `ROUTE_PERMISSIONS` (solo `DIR-01`). Desaparece del menú y las rutas lo redirigen. En Alertas de stock se oculta «Ir a solicitudes de compra» y el código de la solicitud abierta deja de ser enlace sin acceso.
- **Verificación:** typecheck web y vitest (511 + 1 omitida) en verde.

---

## FIX-048: Mapa de salas con zonas y estantes en SVG (REQ-22)

- **Fecha:** 2026-11-20
- **Módulo:** `apps/web/src/features/mapa-salas/`, `packages/api-client`, `packages/types` — [REQ-22](TASKS/REQ-22-MAPA-SALAS.md), plan en [`docs/mapa-salas.md`](docs/mapa-salas.md)
- **Qué cambia:**
  - Ruta `/mapa-salas/:locationId` (y `/mapa-salas`, que abre la última sala vista) para `PAN-01`, `DIR-01` y `AD-01`; entrada «Mapa de salas» en el menú y «Ver mapa» por sala en Ubicaciones.
  - Plano SVG propio, sin librerías: muro de doble línea, zonas y estantes con una celda por cajón; textos de 12 px o más a cualquier escala; pop-up del estante con insumos y unidades por nombre y estado.
  - Edición (`PAN-01`, `DIR-01`): crear, editar y borrar estantes y zonas; arrastre con Pointer Events sin renders de React durante el movimiento (`requestAnimationFrame`), ajuste a 10 cm, validación de muros y superposición, zona por el centro y `PATCH` optimista con vuelta atrás; teclado (flechas, `Shift`, `R`, `Escape`) y `MovePad`; medidas de la sala; asignar cajones a un estante.
  - Zoom por `viewBox` (botones, `Ctrl` + rueda, «Ajustar») y desplazamiento del fondo; «Buscar en la sala» por estante, cajón o producto.
  - Formulario de cajón con estante; inventario acepta `?cajon_id=`; `useProducts` acepta `enabled`.
- **Verificación:** vitest y typecheck en verde; revisión visual a 320–1440 px en claro y oscuro; recorrido de punta a punta contra la API real con PAN-01, DIR-01 y AD-01 (30/30 comprobaciones). El recorrido detectó un cajón repetido en «Asignar cajones» al refrescar (corregido: se quitan duplicados por id).

---

## FIX-049: Mapa en Ubicaciones, edición en modal y datos de prueba (REQ-22, fase 6)

- **Fecha:** 2026-11-20
- **Módulo:** `features/ubicaciones`, `features/mapa-salas`, `components/ui/dialog.tsx`; seeder en `BackEnd-SGIA` — plan en [`docs/mapa-salas.md`](docs/mapa-salas.md) §12
- **Qué cambia:**
  - Ubicaciones (`PAN-01`): el mapa de la sala elegida va a la derecha de la lista de salas, con los cajones debajo (cada uno dice su estante). Se quitó «Ver mapa» de cada fila.
  - «Editar distribución» abre un `Dialog size="2xl"` con toda la edición (rejilla, arrastre, teclado, `MovePad`, estantes, zonas, medidas, cajones); el plano de afuera solo se mira. `Escape` cancela un arrastre o quita la selección antes de cerrar (`Dialog` suma `onEscapeKeyDown`); cerrar guarda un movimiento de teclado pendiente.
  - `/mapa-salas` y su entrada del menú quedan solo para `DIR-01` (edita con el mismo modal) y `AD-01` (solo mira).
  - `useMapScale` y la rueda del zoom se enganchan aunque el `<svg>` aparezca después de la carga (los textos quedaban a 6 px en Ubicaciones).
  - Backend: `MapaSalasDemoSeeder` deja las 8 ubicaciones con zonas A/B/C, siete estantes y todos los cajones asignados.
- **Verificación:** vitest y typecheck en verde; recorrido contra la API real con PAN-01, DIR-01 y AD-01: 27/27.

---

## FIX-050: Compras siempre visible en el header

- **Fecha:** 2026-11-20
- **Módulo:** `apps/web/src/layouts/header-nav.tsx`
- **Qué cambia:** los grupos (Compras) ya no cuentan para el límite de 5 ítems de la barra ni caen en «Más». En DIR-01, Compras pasaba al sexto lugar y sus 6 páginas se mezclaban dentro de «Más».
- **Verificación:** test nuevo en `layout-shell.test.tsx`; captura a 1024 y 1280 px con DIR-01 contra la API real.

---

## FIX-051: Sistema «Trazo» en la app móvil del profesor

- **Fecha:** 2026-11-20
- **Módulo:** `apps/mobile`, `packages/design-tokens` — plan en [`docs/rediseno-movil.md`](docs/rediseno-movil.md), [REQ-DISEÑO](TASKS/REQ-DISEÑO.md)
- **Qué cambia:**
  - Paletas claro/oscuro de `tokens.json` compartidas con el web; tema único `src/theme/`; Geist y Geist Mono.
  - Componentes base móviles (`Button`, `Badge`, `CodeChip`, `Section`, `Row`, `Field`, `TextField`, `StateMessage`, `Screen`, `ScreenHeader`, `SheetHeader`) y campos de selección y fecha reestilizados.
  - Menú inferior en barra de iconos al estilo del riel del sidebar web encogido, en vez de `NativeTabs`.
  - Login, Solicitar, Mis préstamos y Novedades (lista, formulario, detalle) migradas; estados con los tonos y nombres del web (`procesado`/`rechazado` ya no salen en crudo).
  - Splash SGIA sobre papel/grafito; fuera los restos de la plantilla de Expo (logos, iconos de pestaña, `reset-project`).
  - Web: `use-push-notifications.web.ts` vacío; antes la app no abría en navegador por `UnavailabilityError`.
- **Verificación:** `pnpm typecheck` 5/5; vitest web 568 en verde; `expo lint` sin errores nuevos; capturas a 390 px en claro y oscuro con PRO-01 contra la API de desarrollo.

---

## FIX-052: Inicio del profesor en la app móvil

- **Fecha:** 2026-11-20
- **Módulo:** `apps/mobile/src/features/inicio`, `src/app/(app)` — plan en [`docs/inicio-movil.md`](docs/inicio-movil.md), [REQ-09](TASKS/REQ-09-PRESTAMOS-REMOTOS.md)
- **Qué cambia:**
  - Pestaña Inicio (`/`): saludo con «Solicitar equipo», «Reportar una falla» y «Mis préstamos»; búsqueda del catálogo con sugerencias; «Lo que te toca hoy» (en revisión, para retirar, atrasadas); próximas clases; informes abiertos.
  - Solicitar se mueve a `/solicitar` y recibe la búsqueda (`?q=`); Novedades abre el formulario con `?nuevo=`.
  - Estado de los préstamos según la máquina del backend: `en_proceso` = lista para retirar; `procesado` = en préstamo hasta `returned_at`; atraso por `diasAtraso`.
- **Verificación:** typecheck 5/5; capturas a 390 px en claro y oscuro y recorrido de búsqueda, sugerencias y accesos con PRO-01 contra la API de desarrollo.
- **Web:** corregido en FIX-053.

---

## FIX-053: Estados de préstamo según el backend en web y móvil

- **Fecha:** 2026-11-21
- **Módulo:** `packages/api-client` (`services/loan-state.ts`, subruta `@sgia/api-client/loan-state`; `normalizePrestamo`), `apps/web` (`LoanStatusBadge`, `LoanRequestStatusBadge`, `MyLoanRequestsTasks`, filtro de Mis solicitudes), `apps/mobile` (`loan-status.ts`, `loan-summary.ts`)
- **Problema:** el backend solo tiene `pendiente` → `en_proceso` (aprobada y preparada) → `procesado` (entregada) y `rechazado`; la devolución es `returned_at` y el atraso `diasAtraso`. El Inicio web del docente contaba `preparado` y `atrasado` por estado (siempre cero), `LoanStatusBadge` mostraba `procesado` crudo o como «Devuelto», `en_proceso` salía «Pendiente» y `normalizePrestamo` descartaba `returned_at`. El test del Inicio pasaba porque su mock usaba `preparado`.
- **Qué cambia:**
  - Regla única `loanDisplayState(loan)` → `pendiente`, `preparado`, `en_prestamo`, `atrasado`, `devuelto`, `rechazado` y `summarizeTeacherLoans(loans)`; acepta los nombres antiguos. Va en una subruta para que los `vi.mock('@sgia/api-client')` de los tests no la oculten.
  - `normalizePrestamo` conserva `returned_at`.
  - `LoanStatusBadge loan={…}` en cola, mostrador, check-in, historial y ficha de estudiante; el badge del docente dice «En revisión», «Lista para retirar», «En préstamo», «Atrasada», «Devuelta», «Rechazada»; filtros de Mis solicitudes con los mismos nombres.
  - La app móvil usa la misma regla.
- **Verificación:** vitest 573 en verde (tests nuevos de la regla, el normalizador y el badge; mock del Inicio con estados reales); typecheck 5/5. Contra la API de desarrollo con PRO-01 (1 pendiente, 2 en proceso, 1 procesado devuelto, 1 rechazado): web y móvil muestran 1 en revisión, 2 para retirar, 0 atrasadas y los badges correctos; historial de PAN-01 ya distingue «Devuelto» de «En préstamo».


---

## FIX-054: Auditoría de seguridad — mensajes de error sin detalles internos y XSS en la etiqueta

- **Fecha:** 2026-11-22
- **Módulo:** `packages/api-client` (`http.ts`, `services/metrics.ts`), `apps/web` (`ErrorBoundary`, `producto-detail-dialog.tsx`, `config/api.ts`), `apps/mobile` (`login-screen.tsx`, `config/api.ts`) — plan y hallazgos en `BackEnd-SGIA/docs/auditoria-seguridad.md` (H-02 a H-05, H-10)
- **Problema:** con el backend en `APP_DEBUG=true`, un 500 traía el SQL, el host y la base de datos, y la web lo mostraba tal cual: en el barrido con 500 inyectados, `/monitoreo` (AD-01), `/mapa-salas` (AD-01, DIR-01) y `/analitica` (DIR-01) mostraban `SQLSTATE[22P02] … SQL: select * from "products" …`. También se mostraban errores de JavaScript (`ErrorBoundary`), de red (`Failed to fetch`) y del motor GraphQL en inglés. La impresión de etiqueta escribía `barcode` sin escapar con `document.write` (XSS almacenado con acceso al token).
- **Qué cambia:**
  - `apiErrorToMessage`: un 5xx muestra siempre «Ocurrió un error en el servidor…»; errores de red → «No se pudo conectar con el servidor…»; `TypeError`/`SyntaxError` y otros internos → texto genérico; solo los `Error` planos con texto propio pasan. Sin cuerpo, texto por estado (401, 403, 404, 413, 429). `configureApiClient({ debug })` registra lo oculto en consola solo en desarrollo.
  - `graphQLErrorMessage`: solo pasan los errores de resolver (`path`, los `UserError` en español del backend).
  - `ErrorBoundary`: texto fijo; el detalle técnico solo con `import.meta.env.DEV`.
  - Etiqueta: `escapeHtml` del código antes de `document.write` (el backend además limita `barcode` a `[A-Za-z0-9._-]`).
  - Móvil: el login usa `apiErrorToMessage` y no muestra errores internos.
  - `zod` ^4.6.7 en web y móvil (aviso de DoS en ≤4.6.5).
- **Verificación:** vitest 578 en verde (tests nuevos de `apiErrorToMessage` y `graphQLErrorMessage`); typecheck 5/5. Barrido en Chromium de 44 rutas × 4 roles contra la API de desarrollo, con y sin 500 inyectados: sin textos técnicos en pantalla.

## FIX-055: Gráficos con TanStack Charts en vez de Chart.js

- **Fecha:** 2026-11-23
- **Módulo:** `apps/web` (`lib/chart-theme.ts`, `components/ui/chart-legend.tsx`, `features/dashboard`, `features/presupuestos/components/budget-monthly-chart.tsx`, `features/monitoreo/components/login-activity-chart.tsx`, `index.css`) — plan en `docs/graficos-tanstack-charts.md`, [REQ-14](TASKS/REQ-14-DASHBOARDS-ANALITICA.md)
- **Problema:** los gráficos se dibujaban en `<canvas>` con Chart.js: sin foco por teclado ni texto por punto, y los tests mockeaban `react-chartjs-2`, así que no probaban nada del gráfico.
- **Qué cambia:**
  - `@tanstack/charts` 1.5 (renderer SVG) en analítica (barras, línea, dona, área polar), presupuesto mensual (barras agrupadas) y monitoreo (barras apiladas). Se quitan `chart.js` y `react-chartjs-2`.
  - Mismo tema «Trazo»: tokens y paleta de `lib/chart-theme.ts`, con helpers nuevos (`chartTheme`, `categoryAxis`, `valueAxis`, `valueGrid`, `integerTicks`); tooltip con las variables `--ts-chart-tooltip-*`; leyenda HTML (`ChartLegend`) arriba a la izquierda, también en el pop-up ampliado.
  - Monitoreo: marcas del eje en enteros (antes `precision: 0`).
- **Verificación:** vitest en verde con `metric-chart.test.tsx` (geometría real de los 4 tipos en happy-dom) y `chart-theme.test.ts`; typecheck 5/5; lint. Revisión en Chromium contra la API de desarrollo: analítica en claro, oscuro y 390 px, tooltip, pop-up ampliado, presupuesto mensual y monitoreo, sin errores de consola.

## FIX-056: Cajones llenos en Ubicaciones y en el mapa de salas

- **Fecha:** 2026-11-23
- **Módulo:** `packages/types` (`producto.ts`, `mapa-sala.ts`), `packages/api-client` (`services/locations.ts`, `services/room-map.ts`, `hooks/locations.ts`), `apps/web` (`features/mapa-salas`, `features/ubicaciones`, `features/auth/types/roles.ts`) — contrato en `BackEnd-SGIA/docs/cajones-llenos.md`, [REQ-22](TASKS/REQ-22-MAPA-SALAS.md)
- **Qué cambia:**
  - Nuevo estado `lleno` del cajón (`PATCH /api/cajones/{id}`), marcado a mano por `DIR-01` y `PAN-01`; informativo, no bloquea asignar productos.
  - Mapa: la celda del cajón lleno va en azul suave (`fill-info-bg`, borde `stroke-info`), el estante lo dice en su nombre accesible («1 cajón lleno»), la lista de estantes suma «N llenos» y bajo el plano aparece la leyenda «Cajón lleno».
  - Pop-up del estante: badge «Lleno» por cajón y botón «Marcar lleno» / «Quitar lleno» para editores.
  - Ubicaciones: badge «Lleno» y botón de ícono por cajón (`CajonLlenoButton compact`).
  - `useUpdateCajon` también invalida el contenido de estantes; el normalizador de cajones conserva `lleno` (el recorrido real detectó que lo descartaba).
- **Verificación:** vitest en verde (tests nuevos en `sala-svg`, `estante-contenido-dialog`, `room-map-hooks` y `ubicaciones-page`); typecheck 5/5; recorrido en Chromium contra la API de desarrollo 20/20 (PAN-01 lista y mapa, DIR-01 `/mapa-salas`, AD-01 solo lectura y `403`, 390 px). Datos de prueba restaurados (ningún cajón queda lleno).

## FIX-058: Exportación de préstamos en PDF y Excel, y campana con sonido y notificaciones que se quitan

- **Fecha:** 2026-11-23
- **Módulo:** `packages/api-client` (`services/loans.ts`, `services/products.ts`, `hooks/products.ts`), `apps/web` (`historial-prestamos-page.tsx`, `features/equipos/utils/download.ts`, `features/alertas`, `lib/notification-sound.ts`) — plan y contrato en `BackEnd-SGIA/docs/exportaciones-y-campana.md`, [REQ-11](TASKS/REQ-11-HISTORIAL-AUDITORIA-PRESTAMOS.md), [REQ-06](TASKS/REQ-06-ALERTAS-STOCK-CRITICO.md)
- **Problema:** auditoría de todos los archivos que genera el sistema (contra la API real y en Chromium): fichas técnicas, hojas de vida, informes de novedades y etiquetas funcionaban; **los dos botones de exportación del historial de préstamos fallaban** («Error al exportar archivo») porque `exportLoans` leía el archivo como JSON, las fechas no llegaban (`from_date` en vez de `from`) y el «Excel» era un CSV guardado como `.xlsx`. Los tests no lo detectaban porque mockeaban el hook. Además `downloadBlob` revocaba la URL en el mismo tick (Firefox y Safari pueden cancelar la descarga).
- **Qué cambia:**
  - Exportación: `getBlob`, `from`/`to`, `.xlsx` real generado por el backend, nombre con fecha local y errores con `apiErrorToMessage`. `downloadBlob` libera la URL un segundo después.
  - Campana: consulta cada 60 s; tono de prueba de dos notas (Web Audio) cuando llega una alerta nueva; al pasar el mouse (o con foco) el ítem se pone rojo en 300 ms y aparece un basurero; clic o Enter la quita solo para el usuario (`POST /api/alerts/{id}/dismiss`, optimista) sin cerrar el menú. La bandeja `/alertas` y los demás usuarios la siguen viendo.
- **Verificación:** vitest en verde (servicio de exportación con un `Response` real, `download.test.ts`, `notification-bell.test.tsx` con el cliente real y `fetch` simulado, sonido solo con alertas nuevas); typecheck 5/5; lint. Recorrido contra la API de desarrollo: PDF y `.xlsx` como DIR-01 y PAN-01 y con rango de fechas (abiertos en LibreOffice); campana 14/14 con mouse real (transición medida, quitar, tono al llegar una alerta), claro y oscuro.

## FIX-059: Avisos emergentes propios (sonido, hover rojo y clic para quitar) y campana como antes

- **Fecha:** 2026-11-23
- **Módulo:** `apps/web` (`lib/toast.ts`, `lib/is-toaster-event.ts`, `components/ui/toaster.tsx`, `toast-card.tsx`, `dialog.tsx`, `sheet.tsx`, `app.tsx`, `index.css`, `features/alertas/components/notification-bell.tsx`) — plan en `docs/avisos-emergentes.md`
- **Qué cambia:**
  - Los avisos dejan `sileo` por un componente propio con la misma API (`toast.success/error/warning/info`, 204 llamadas sin cambios): estilo «Trazo», tipo oración, ícono de estado, máximo 4, 4 s (errores 6 s) con pausa mientras el mouse está encima.
  - Suenan al aparecer (tono de prueba de dos notas; varios juntos suenan una vez). Al pasar el mouse o con foco se ponen rojos en 300 ms con un basurero; clic, Enter o Espacio los quitan. Quitar un aviso con un modal u hoja abiertos no los cierra.
  - La campana vuelve a como estaba (sin hover rojo; el clic lleva a `/alertas`) y conserva el sonido cuando llega una alerta de stock nueva. El hover y el clic para quitar del FIX-058 eran para los avisos, no para la campana.
- **Verificación:** vitest en verde (`toaster.test.tsx`: sonido, rojo, clic/Enter, temporizador con pausa, máximo 4, aviso desprendido y modal que no se cierra; `notification-bell.test.tsx`); typecheck 5/5; lint. Recorrido en Chromium contra la API de desarrollo 12/12.

## FIX-060: Avisos con el aspecto de sileo

- **Fecha:** 2026-11-23
- **Módulo:** `apps/web` (`components/ui/toast-card.tsx`, `toaster.tsx`, `index.css`) — `docs/avisos-emergentes.md` §9–13
- **Qué cambia:** los avisos propios (FIX-059) vuelven a verse como con sileo: píldora de 40 px oscura en claro (`#1a1a1a`) y clara en oscuro (`#f2f2f2`), ícono del estado en un círculo tintado y título en el color del estado (los `oklch` de sileo), tarjeta de radio 20 px cuando hay descripción, alineados a la derecha con 12 px entre avisos y entrada con su resorte y desenfoque. Se conservan el sonido, el rojo gradual al pasar el mouse (ahora toda la píldora, con el ícono convertido en basurero) y el clic para quitar sin cerrar modales. Títulos en tipo oración.
- **Verificación:** `toaster.test.tsx` (píldora/tarjeta, color del estado, hover rojo, clic, temporizador, modal); recorrido en Chromium contra la API de desarrollo 12/12 y capturas en claro y oscuro.

## FIX-061: Centro de préstamos: cada número dice qué cuenta

- **Fecha:** 2026-11-24
- **Módulo:** `apps/web` (`features/prestamos/pages/prestamos-menu-page.tsx`) — REQ-10 / REQ-11
- **Problema:** el aviso «2 pendientes» de la tarjeta «Cola de solicitudes remotas» contaba todos los préstamos en estado `pendiente` (también un presencial), pero la cola (`GET /api/loans/pending`) solo lista los remotos: al abrirla aparecía 1. Además, «Préstamos en curso» y «atrasados» se superponían sin decirlo, y «Despachos listos para entrega» era un texto fijo sin número.
- **Qué cambia:**
  - Mostrador: «Entregados sin devolver: N · M vencidos» (procesados con `returned_at` nulo; los vencidos en `text-danger`).
  - Cola: el aviso «N por revisar» usa `usePendingLoans` (la misma consulta que la cola) y el detalle pasa a «Aprobadas, esperando retiro: N» (remotas en `en_proceso`).
  - Historial: el aviso dice «N vencidos sin devolver».
- **Verificación:** números cruzados contra Postgres para el Pañol Central Temuco (4 sin devolver, 4 vencidos, 1 remota pendiente, 2 aprobadas por retirar) y vistos iguales en Chromium como PAN-01 contra la API de desarrollo, claro y oscuro; `prestamos-menu-page.test.tsx` (4 tests); typecheck; lint.

## FIX-062: Ubicaciones de un vistazo (salas, plano a la medida y panel lateral de cajones)

- **Fecha:** 2026-11-24
- **Módulo:** `apps/web` (`features/ubicaciones/*`, `features/mapa-salas/components/sala-mapa-panel.tsx`, `sala-svg.tsx`, `estantes-list.tsx`, `hooks/use-element-size.ts`, `lib/fit-size.ts`) — plan en `docs/ubicaciones-distribucion.md` (REQ-05, REQ-22)
- **Problema:** para ver la sala, su plano y sus cajones había que desplazar la página; el usuario achicaba el navegador al 60 %. El plano tenía un alto máximo fijo y en salas altas la escala de sus textos dejaba de ser exacta.
- **Qué cambia:**
  - Tres columnas sin desplazar la página: salas (una línea por sala, editar/eliminar al pasar el mouse), plano que toma el mayor tamaño que cabe con la proporción de la sala, y panel lateral «Cajones (N)» con pestañas Cajones y Estantes que se abre o cierra desde la barra del plano (recordado en `localStorage`).
  - Distribución por el ancho del área de trabajo (no de la ventana): angosta < 640 px (selector de sala, plano con su proporción, panel como hoja), media 640–939 px (salas + plano, panel como hoja) y ancha ≥ 940 px (panel acoplado); 24 px de histéresis para no alternar en el umbral.
  - Tocar un estante filtra el panel a sus cajones y lo resalta en el plano («Ver productos» abre el contenido de siempre, con editar y asignar); pasar por un cajón resalta su estante. `/mapa-salas` no cambia.
- **Verificación:** vitest en verde (`ubicaciones-page.test.tsx` con distribución ancha y angosta, `workspace-mode.test.ts`, `fit-size.test.ts`, `sala-mapa-panel.test.tsx`); typecheck; lint. Recorrido en Chromium contra la API de desarrollo como PAN-01 en 12 combinaciones (1440 a 320 px, claro y oscuro, menú abierto y encogido, barra superior): plano siempre dentro de su caja, sin desplazamiento lateral y sin desplazar la página en las distribuciones media y ancha; 29/29 interacciones con mouse real.

## FIX-063: Ubicaciones: panel solo de estantes desplegables y pop-up por cajón

- **Fecha:** 2026-11-24
- **Módulo:** `apps/web` (`features/ubicaciones/components/estantes-panel.tsx`, `cajon-row.tsx`, `lib/estante-groups.ts`, `pages/ubicaciones-page.tsx`; `features/mapa-salas/components/cajon-contenido-dialog.tsx`, `cajon-elementos.tsx`; `components/ui/dialog.tsx`, `sheet.tsx`, `lib/use-return-focus.ts`) — `docs/ubicaciones-distribucion.md`, «Cambio: panel solo de estantes desplegables»
- **Qué cambia:**
  - El panel lateral deja las pestañas Cajones/Estantes: lista solo los estantes (zona, cajones, elementos, stock crítico) y cada uno se despliega (uno a la vez) mostrando sus cajones; los cajones sin estante van al final. El botón del plano pasa a «Estantes (N)».
  - Cada cajón muestra **cuántos elementos guarda** sin hacer clic (insumos activos + unidades, la misma regla del backend) y al hacer clic abre un **pop-up con la lista** (productos con cantidad, equipos y maquetas con unidades por estado, «Ver en inventario» y marcar lleno). Tocar un estante en el plano lo despliega en el panel y lo resalta; «Ver todo el estante» abre el pop-up del estante de siempre.
  - Los cajones de cada estante salen del plano (completo): antes la lista de cajones se cortaba en 15 porque la API pagina de a 15.
  - Modales y hojas abiertos desde código devuelven el foco a quien los abrió al cerrarse (antes quedaba en `<body>`), en toda la app.
- **Verificación:** vitest en verde (630); typecheck; lint. Recorrido en Chromium contra la API de desarrollo como PAN-01: 26/26 (conteos iguales a Postgres en los cinco cajones con contenido de PCENTRAL, pop-up encima de la hoja a 390 y 1024 px, sin desplazamiento lateral) y teclado 5/5 (Enter/Espacio despliegan, Tab al cajón, Enter abre el pop-up y el foco vuelve al cerrar).

## FIX-064: Sonido de notificación elegido por el usuario

- **Fecha:** 2026-11-24
- **Módulo:** `apps/web` (`lib/notification-sound.ts`, `assets/sounds/notificacion.mp3`) — `docs/avisos-emergentes.md`
- **Qué cambia:** los avisos emergentes y las alertas nuevas de la campana suenan con el mp3 que envió el usuario («New Notification 010» de Universfield, licencia de Pixabay) en vez de los dos tonos generados con Web Audio. Un solo `<audio>` reutilizado a volumen 0,6 que vuelve a empezar si llegan varias seguidas; si el navegador bloquea el sonido, falla en silencio.
- **Verificación:** `notification-sound.test.ts` (archivo, volumen, reinicio, bloqueo), `toaster.test.tsx` y `notification-bell.test.tsx`; typecheck; lint; build de producción con el mp3 empaquetado; prueba real en Chromium: al marcar un cajón lleno aparece el aviso y el mp3 suena sin errores (el cajón quedó como estaba).

## FIX-065: Mantenciones: carreras de un vistazo y bandeja filtrable por carrera

- **Fecha:** 2026-11-24
- **Módulo:** `apps/web` (`features/mantenciones/*`), `packages/types` (`MaintenanceRecordQueryParams`); backend `GET /api/maintenance-records?career_id=` / `sin_carrera=1` — plan en `BackEnd-SGIA/docs/mantenciones-por-carrera.md` (REQ-18)
- **Problema:** la tabla por carrera repetía números (unidades y total), su barra gris no distinguía en curso de finalizadas y en el teléfono se cortaba con desplazamiento lateral; las carreras no se conectaban con la bandeja; cifras, aviso de vencidas (ámbar a mano), tablas en 12 px y pesos 600 fuera del sistema «Trazo».
- **Qué cambia:**
  - Cifras con `Metric` en `CellGrid` (En curso, Vencidas sin enviar, Finalizadas, Unidades atendidas); 2 × 2 en el teléfono.
  - Una celda por carrera con código, nombre completo, total, barra apilada por estado (en curso `warn`, finalizadas `ok`, anuladas neutro; largo proporcional a la carrera con más mantenciones), desglose en texto y leyenda; las carreras sin mantenciones en una línea al pie.
  - Tocar una carrera filtra la bandeja (`aria-pressed`; tocarla de nuevo o «Ver todas las carreras» lo quita); la bandeja suma un selector de carrera y su título dice la carrera elegida. En pantallas angostas la bandeja se lleva a la vista.
  - Aviso de vencidas con tokens `warn` y chips de código. Bandeja en `TableFrame` (estado como control segmentado, tipo y carrera), filas 13–14 px y `MobileRow` en el teléfono.
- **Verificación:** vitest en verde (639); typecheck; lint; backend `MaintenanceRecordTest` (filtro por carrera, combinado con estado, sin carrera y `422`), suite completa (699), Pint y Larastan. Recorrido en Chromium contra la API como PAN-01 y DIR-01: 28/28, celdas iguales a Postgres y filtros que devuelven exactamente las mantenciones de cada carrera.

## FIX-066: Mantenciones más compacto y con la paleta del sitio

- **Fecha:** 2026-11-24
- **Módulo:** `apps/web` (`features/mantenciones/components/maintenance-career-list.tsx`, `maintenance-metrics.tsx`, `maintenance-due-notice.tsx`, `maintenance-inbox.tsx`, `pages/mantenciones-page.tsx`) — `BackEnd-SGIA/docs/mantenciones-por-carrera.md`, «Revisión compacta»
- **Problema:** el usuario no quedó conforme con FIX-065: las tarjetas por carrera ocupaban mucho y las barras y cifras en verde y amarillo desentonaban con el sitio.
- **Qué cambia:** las carreras pasan a una columna de filas de dos líneas (código, nombre, total; barra delgada y «N en curso») junto a la bandeja desde 1024 px, con «Todas las carreras» arriba y la elegida marcada como en el menú; barras en burdeo (en curso) y grises (finalizadas, anuladas); cifras sin color en una franja de 4 (2 × 2 en el teléfono); aviso de vencidas en una franja neutra de una línea; la bandeja junta «Tipo y ejecución» y deja el selector de carrera a la lista.
- **Verificación:** vitest en verde (637); typecheck; lint. Recorrido en Chromium contra la API (PAN-01 y DIR-01) 32/32: filas iguales a Postgres, filtro por carrera exacto, sin verde ni amarillo en lista y cifras, tabla sin desplazamiento lateral a 1280 × 720 con el menú abierto, 390 px en oscuro y teclado.

## FIX-067: Saludo de Inicio con el nombre escrito a máquina

- **Fecha:** 2026-11-24
- **Módulo:** `apps/web` (`features/inicio/components/typewriter-name.tsx`, `hooks/use-typewriter.ts`, `home-hero.tsx`, `index.css` `ui-caret`), `apps/mobile` (`features/inicio/components/typewriter-name.tsx`, `hooks/use-typewriter.ts`, `home-hero.tsx`), `packages/design-tokens` (`typewriter.ts`) — `docs/saludo-animado.md`
- **Qué cambia:** en «Hola, {nombre}» el nombre se escribe letra por letra, queda 2,8 s, se borra y vuelve a escribirse, con un guion bajo burdeo como cursor que parpadea mientras está completo. Sin saltos de diseño (el nombre reserva su lugar), el lector de pantalla oye «Hola, {nombre}» una sola vez y con movimiento reducido queda fijo y sin cursor. En la web se detiene con la pestaña oculta. Es la única animación continua permitida (regla de movimiento del skill `sgia-design`).
- **Verificación:** vitest en verde (644); typecheck; lint (los 3 errores de `expo-notifications` del lint móvil ya existían). Recorrido en Chromium: web con PAN-01, DIR-01, AD-01 y PRO-01 (secuencia, tamaño fijo, cursor, árbol de accesibilidad, movimiento reducido, 390 px) y app móvil en Expo web 7/7.

## FIX-068: Accesos de demostración por rol (login y «Cambiar rol»)

- **Fecha:** 2026-11-25
- **Módulo:** `apps/web` (`features/auth/lib/demo-accounts.ts`, `hooks/use-demo-login.ts`, `components/demo-role-switcher.tsx`, `context/auth-context.tsx` `switchAccount`, `pages/login.tsx`, `layouts/app-layout.tsx`, `vite-env.d.ts`, `.env.example`) — `docs/accesos-demo.md`
- **Problema:** para presentar el sistema había que cerrar sesión y escribir correo y contraseña en cada cambio de rol; los accesos rápidos del login solo existían en `vite dev` y solo rellenaban el formulario.
- **Qué cambia:** en el login, «Entrar como (demostración)» con un botón por rol que entra directo; dentro de la app, un botón flotante «Cambiar rol» (abajo a la derecha, en ambos layouts) que revoca el token actual, entra con la otra cuenta sin pasar por `/login`, vacía la caché y lleva a Inicio. Se activa en `vite dev` con `VITE_DEV_QUICK_LOGIN_PASSWORD` o en un build con `VITE_DEMO_LOGIN_PASSWORD` (solo despliegues de presentación: la contraseña queda en el JS público). `deploy-aws/sgia-aws.sh` lo activa con `SGIA_DEMO=1`.
- **Verificación:** vitest en verde (647; con la máquina cargada fallan por tiempo `mapa-sala-performance` y `cola-prestamos-page`, que pasan aislados y en una corrida tranquila); typecheck; lint. Recorrido en Chromium contra el despliegue de AWS 9/9: login con los cuatro botones, un clic entra como PAN-01, cambios a DIR-01, AD-01, PRO-01 y PAN-01 con el menú del rol correcto, token anterior revocado (401) y sin pasar por `/login`.

## FIX-069: Modal de revisión de factura centrado y responsivo

- **Fecha:** 2026-11-25
- **Módulo:** `apps/web` (`features/ingresos-factura/components/invoice-intake-review-sheet.tsx`, `invoice-review-form.tsx`, `invoice-file-preview.tsx`)
- **Problema:** desde 640 px el modal de revisión (factura + productos escaneados) quedaba con la mitad fuera de la pantalla por arriba: `top-1/2 -translate-y-1/2` chocaba con el `sm:inset-y-0` del `Sheet` centrado. Con los ítems del OCR, la tabla cortaba cantidad y precio (1440 px: «8999C»; 768 px: 1 o 2 dígitos) y en el teléfono se desplazaba hacia el lado.
- **Qué cambia:** el modal se centra con márgenes automáticos (90 dvh de alto, hasta 1280 px de ancho; pantalla completa bajo 640 px). Desde 1280 px la revisión ocupa 2/3 y la factura 1/3; en una columna la vista previa mide media pantalla. Los ítems son tabla cuando su área mide 48rem o más y tarjetas apiladas (producto, cajón, cantidad, precio y subtotal con rótulo) por debajo (container query `@3xl`). Solo cambian clases: mismos campos y `aria-label`.
- **Verificación:** vitest en verde (647); typecheck; lint. Chromium contra la API local con los ítems del OCR inyectados en la respuesta del borrador: modal centrado en 1440, 1920, 1024, 768 y 640 px y a pantalla completa en 390; tabla igual de ancha que su contenedor (sin desplazamiento lateral) en todos los anchos.

## FIX-070: Botón «Exportar Excel» en cada listado

- **Fecha:** 2026-11-25
- **Módulo:** `packages/api-client` (`http.ts` `getBlobResponse`, `services/reports.ts` `exportReport`, `hooks/reports.ts` `useExportReport`, `services/loans.ts` `loanExportFilters`), `packages/types` (`LoanExportParams.search`), `apps/web` (`components/shared/export-excel-button.tsx` y las 14 pantallas con listado) — `BackEnd-SGIA/docs/reportes-excel.md`
- **Qué cambia:** inventario, equipos, alertas, mantenciones, novedades, estudiantes, solicitudes, órdenes, facturas, presupuestos, proveedores, auditoría, usuarios y monitoreo tienen el botón «Exportar Excel» junto al título. Envía a `GET /api/<recurso>/export` los filtros que la pantalla manda a su listado (sin paginación); sin filtros sale el reporte completo. El aviso dice «con filtros» o «completo», avisa si el backend cortó en 10.000 filas (`X-Report-Truncated: 1`) y el archivo toma el nombre de `Content-Disposition`. El historial de préstamos usa el mismo botón y ahora envía el estado (traducido como en el listado) y la búsqueda, también en el PDF. Mantenciones y monitoreo suben a la página el estado/tipo de la bandeja y la ventana de horas para poder exportarlos.
- **Verificación:** vitest en verde; typecheck; lint web sin errores (los 3 de `expo-notifications` del lint móvil ya existían).

## FIX-071: Centro de reportes `/reportes` con vista previa

- **Fecha:** 2026-11-25
- **Módulo:** `packages/api-client` (`services/reports.ts` `fetchReportPreview`, `fetchMyReportDownloads`, `reportDownloadRequest`, `reportUrl`; `hooks/reports.ts` `useReportPreview`, `useMyReportDownloads`, `reportKeys`, `useExportReport` invalida «mis descargas»; `services/equipments.ts` `productEstadoForEquipmentStatus` y `categoriaId`; `search` en `fetchCriticalStockAlerts`; `useSuppliers` con `keepPreviousData`), `packages/types` (`Equipo.categoriaId`, `CriticalStockAlertQueryParams.search`), `apps/web` (`features/reportes/*`, `app.tsx`, `features/auth/types/roles.ts`, `layouts/nav-config.ts`, `equipos-page.tsx`, `alertas-stock-page.tsx`, `proveedores-page.tsx`) — `BackEnd-SGIA/docs/centro-reportes.md`, `TASKS/REQ-REPORTES-CENTRO.md`
- **Qué cambia:** nueva página «Reportes» (DIR-01, PAN-01, AD-01; al final del menú de cada rol) con maestro-detalle: catálogo del rol agrupado (Operación, Compras, Administración, Paquetes) con etiqueta «foto»/«período», y a la derecha descripción, hojas, filtros declarados en `catalog.ts` con los nombres del backend, selector de período (año, semestre, mes, rango, últimos 30 días; por defecto el semestre en curso; fechas locales visibles), «Alcance», vista previa (`preview=1`, 400 ms tras el último cambio, pestañas por hoja e «Info», formato de Excel, totales, «Mostrando 20 de N filas», aviso de corte, sin parpadeo dentro del mismo reporte) y «Descargar Excel» con exactamente los parámetros de la vista previa (deshabilitado mientras los filtros se asientan). «Mis descargas» (hoja lateral) lista las últimas descargas con filtros legibles y «Repetir». Incluye «Informe del período» (`/reports/period`, período obligatorio). `/equipos` exporta `/products/export?type=equipo` con `search`, `oracle_category_id` (id tomado de un equipo de la categoría elegida) y `estado` del servidor; `/alertas` y `/compras/proveedores` envían `search` al listado y al Excel en vez de filtrar la página cargada.
- **Pendiente de backend:** `preview=1` en cada `/export`, `GET /api/reports/period`, `GET /api/me/report-downloads`, `from`/`to` en alertas, novedades, órdenes y monitoreo, `estado`/`oracle_category_id` en productos y `search` en alertas. Hasta entonces la vista previa de esos reportes muestra el error del servidor y el filtro nuevo se ignora o responde `422`. Falta la prueba contra la API real con los tres roles (fase 8 del plan).
- **Verificación:** vitest en verde (119 archivos, 692 pruebas); typecheck; lint web sin errores.

---

## Foto de factura desde la app móvil (DIR-01)

- **Fecha:** 2026-11-28
- **Módulo:** `apps/mobile` (`features/facturas`, `features/auth`, `(app)/_layout.tsx`) y `packages/types` (`UploadInvoiceIntakePayload.file` pasa a `Blob`).
- **Cambio:** el director entra a la app, toma o elige la foto de una factura y crea un borrador; lo revisa y confirma en la web. Sin cambios de backend.
- **Verificación:** `pnpm typecheck` 5/5; web 700 aprobadas y 1 omitida; flujo probado en Expo web. Sin probar en teléfono. `expo lint` mantiene los 3 errores previos de `expo-notifications`.

---

## Cuenta y cierre de sesión en la app móvil

- **Fecha:** 2026-11-28
- **Módulo:** `apps/mobile` (`features/cuenta`).
- **Cambio:** pestaña «Cuenta» en el menú de iconos (docente y director; el director suma Facturas y Cuenta) con datos, «Cerrar sesión» arriba, contraseña tras un botón y sesiones. Sin cambios de API.
- **Verificación:** `tsc` sin errores; probado en Expo web. Sin probar en teléfono.

---

## Facturas, cotizaciones y carga masiva

- **Fecha:** 2026-11-28
- **Cambios:** carrera detectada y presupuesto preelegido en la revisión de factura; compra anterior sin descuento; comparación de cotizaciones por ítem con puntos y fallas; lectura automática y subida de varias cotizaciones; carga masiva de inventario desde Excel o CSV (nueva dependencia `read-excel-file`).
- **Pendiente:** validar con facturas, cotizaciones y planillas reales.

---

## Cierre de brechas de la matriz

- **Fecha:** 2026-11-28
- **Cambios:** alertas para el administrador, aviso de solicitudes al pañol, documento en novedades, pantalla Catálogos y parámetros, baja lógica, foto de producto, menos demandados, factura en borrador del pañol, horario de atención en web y app, correcciones de accesibilidad.
- **Sin revisar en teléfono** los cambios de la app (horario).

---

## Selector común para subir fotos y archivos

- **Fecha:** 2026-11-28
- **Módulo:** `components/ui/file-picker.tsx` en los 9 puntos de subida de la web; `components/ui/photo-picker.tsx` en la app (novedades y factura).
- **Cambio:** reemplaza el selector gris del navegador por una zona para arrastrar o elegir, con miniatura, tamaño, «Cambiar» y «Quitar». La app usa el mismo lenguaje visual con «Tomar foto» y «Galería» (probado en Expo web, sin probar en teléfono).

---

## Ojo para mostrar u ocultar contraseñas

- **Fecha:** 2026-11-28
- **Módulo:** web `components/ui/password-input.tsx` (cambiar contraseña y formulario de usuarios; el login ya lo tenía); app `components/ui/password-field.tsx` (login y «Cuenta»).
- **Verificación:** 710 pruebas web aprobadas y 1 omitida; login móvil probado en Expo web.

---

## Plantillas Excel para la carga masiva de inventario

- **Fecha:** 2026-12-02
- **Cambios:** el diálogo «Importar inventario» ofrece dos plantillas `.xlsx`: mínima (nombre, tipo, cantidad, categoría y carrera, para insumos) y completa (todos los campos; necesaria para equipos y maquetas). Cada una trae una fila 2 de ayuda (obligatoriedad, qué va y un ejemplo), que la importación ignora sin correr la numeración, y una hoja «Instrucciones», que tampoco se importa. Los textos viven en `IMPORT_FIELDS` (`help`, `example`). El `.xlsx` se arma en el navegador (`import-template.ts`), sin dependencia nueva.
- **Sin abrir** en Excel ni LibreOffice; validado con `read-excel-file`, `unzip -t` y subiendo la plantilla al diálogo.

---

## Analítica: primero los datos, luego el gráfico recomendado

- **Fecha:** 2026-12-03
- **Módulo:** `apps/web` (`features/dashboard`: `chart-config-modal.tsx`, `chart-type-picker.tsx`, `lib/chart-recommendation.ts`, `lib/metric-chart-definition.ts`, `metric-chart.tsx`, `dashboard-page.tsx`), `packages/types` (`ChartType`) y backend (`MetricsService::CHART_TYPES`).
- **Cambio:** «Nuevo gráfico» abre el menú sin tipo: el usuario elige entidad, cálculo, agrupación y período, y abajo ve todos los tipos como miniaturas dibujadas con sus datos reales (una sola consulta), con los recomendados primero y el motivo (serie en el tiempo → línea; pocas porciones de un total → dona; muchas categorías o ranking → barras horizontales; promedios → barras). Tipos nuevos: `HORIZONTAL_BAR`, `PIE` y `TREEMAP`. El catálogo de arrastre se mantiene y preselecciona su forma. Las plantillas del servidor se ofrecen como atajos sin filtrar por tipo.
- **Verificación:** vitest web 723 aprobadas (la de fluidez de `mapa-salas` falló una vez por carga y pasa sola); typecheck web; lint sin errores. Backend `UserChartTest` y `MetricsGraphQLTest` en verde. `@sgia/mobile` typecheck mantiene el error previo de rutas `/cuenta`.

---

## Barra superior: atajo a «Fichas de equipos» en Mantención

- **Fecha:** 2026-12-03
- **Módulo:** `apps/web` (`layouts/nav-config.ts` `HEADER_GROUPS.shortcuts`, `layouts/header-nav.tsx`).
- **Cambio:** el grupo Mantención de la barra superior repite `/equipos` como «Fichas de equipos» (director y pañolero; la pantalla sigue en Inventario). Un atajo no marca su grupo como activo.
- **Verificación:** vitest de `layouts` en verde; typecheck y lint; probado en el navegador como director.

---

## Solicitud del profesor: pañol sugerido por la carrera

- **Fecha:** 2026-12-03
- **Módulo:** `apps/web` (`features/profesor/components/loan-request-form.tsx`, `components/shared/career-select.tsx`), `apps/mobile` (`src/app/(app)/solicitar.tsx`) y `packages/types` (`Career.area`, `Career.storeroom_id`). Contrato en `BackEnd-SGIA/docs/panol-por-carrera.md`.
- **Cambio:** al elegir la carrera, el pañol se rellena con el de su área («Sugerido para tu carrera.»). El docente puede cambiarlo: el campo avisa a qué pañol corresponde la carrera y, al enviar, un diálogo pide confirmar («¿Enviar a otro pañol?», «Volver» / «Enviar igual»; en móvil, `Alert`). Los laboratorios siguen filtrados por el pañol elegido hasta que el backend acepte salas de cualquier pañol.
- **Verificación:** vitest web 726 aprobadas (2 nuevas en `loan-request-form.test.tsx`); typecheck web; lint sin errores; probado en el navegador con `docente@` (ADV → Pañol Diseño con ALM1, ALM2, ATD1 y ATD2; aviso al cambiar a Automatización). `@sgia/mobile` typecheck mantiene el error previo de rutas `/cuenta`; el móvil no se probó en dispositivo.

---

## Solicitud del profesor: sala de la clase con búsqueda en toda la sede

- **Fecha:** 2026-12-03
- **Módulo:** `apps/web` (`features/profesor/components/room-combobox.tsx` nuevo, `loan-request-form.tsx`; `useDebouncedValue` pasa de `features/reportes/hooks` a `lib/`), `apps/mobile` (`features/prestamos/components/room-search-field.tsx` nuevo, `src/app/(app)/solicitar.tsx`) y backend (`StoreLoanRequest`: la sala puede ser de cualquier pañol).
- **Cambio:** «Laboratorio» pasa a «Sala de la clase»: es donde se hace la clase, no donde se guarda el material. Se escribe el código, el nombre o el piso («A305», «computación», «plc») y aparecen las salas y talleres de toda la sede (`GET /api/locations?search=`, 20 por búsqueda); en web se elige con clic o flechas y Enter. Cambiar de pañol ya no borra la sala.
- **Verificación:** vitest web 727 aprobadas (nueva prueba de búsqueda); typecheck web; lint sin errores; backend `--filter=Loan` 143 aprobadas; probado en el navegador («a30» → A301, A302…; «plc» → ALPLC, DLPLC1, DLPLC2). El móvil no se probó en dispositivo; su typecheck mantiene el error previo de rutas `/cuenta`.

---

## Mantenciones: ficha de registro por unidad y barra por carrera en colores de estado

- **Fecha:** 2026-12-04
- **Módulo:** `apps/web` (`features/mantenciones/components/maintenance-checklist-sheet.tsx`, `historical-maintenance-dialog.tsx` nuevo, `maintenance-career-list.tsx`; `features/inventario/components/producto-unidades-panel.tsx`), `packages/types` y `packages/api-client`. Contrato en `BackEnd-SGIA/docs/mantenciones-por-carrera.md` (decisiones 12–15).
- **Origen:** la «Ficha de registro de mantenimiento de equipo» en papel: una por unidad, con fecha, actividad en siglas (REV-A, REV-C, PRFG), empresa, OC y costo. Las siglas se olvidan con el tiempo.
- **Cambio:** cerrar una mantención exige «Actividad realizada» (en palabras) y permite elegir la fecha de realización (hoy por defecto) y la orden de compra. Nuevo botón «Registrar mantención realizada» en cada unidad (`PAN-01`) para pasar las filas de la ficha en papel ya finalizadas, sin cambiar el estado de la unidad. En «Por carrera», en mantención va en amarillo, completadas en verde y faltantes (unidades con mantención vencida, `due`) en rojo; reemplaza la decisión 8 (solo burdeo y grises).
- **Verificación:** vitest web en verde (nuevo `historical-maintenance-dialog.test.tsx`); typecheck web y paquetes; backend `MaintenanceRecordTest`, `UnitLifeSheetTest` y `ResourceContractTest` en verde.

---

## Foto opcional para reconocer insumos, equipos y maquetas

- **Fecha:** 2026-12-04
- **Módulo:** `apps/web` (`features/inventario/components/producto-form-dialog.tsx`, `features/equipos/components/equipment-spec-sheet.tsx`), `packages/types` (`Equipo.has_photo`), `packages/api-client` (`toEquipo`) y backend (`EquipmentPdfService`, `pdf/partials/photo.blade.php`).
- **Cambio:** el alta y la edición de producto tienen el campo «Foto (opcional)» (jpg, png o webp, 5 MB) para cualquier tipo; se sube después de guardar y, si falla, el producto queda guardado y se avisa. La ficha de Equipos muestra la foto (solo lectura). La ficha técnica PDF y la hoja de vida PDF de cada unidad llevan la foto arriba si existe. Nunca es obligatoria.
- **Verificación:** vitest web en verde (nuevo `producto-form-photo.test.tsx`); typecheck web y paquetes; backend `UnitLifeSheetTest` (foto en ambos PDF, insumo y equipo) en verde; WebP probado con dompdf.


---

## Inventario: acciones siempre a la vista y tabla sin barra lateral en notebook

- **Fecha:** 2026-12-04
- **Módulo:** `apps/web` (`features/inventario/components/inventario-table.tsx`, `components/ui/table-styles.ts`: nuevo `STICKY_END_CLASS`).
- **Problema:** la tabla medía ~1470 px; en un notebook había que desplazar la barra horizontal para llegar a los botones de cada fila.
- **Cambio:** la columna «Acciones» queda fija a la derecha (sigue el fondo al pasar el puntero). Ubicación en dos líneas como máximo (completa en `title`), badge de stock corto («2 / mín 5», con «Stock crítico» en `title` y texto para lectores de pantalla), títulos «Área» y «Ubicación» y relleno de 12 px. A 1366 px la tabla cabe entera (1012 px); en pantallas más angostas se desplaza, pero las acciones no se pierden.
- **Verificación:** vitest web en verde (actualizado `alertas-stock.test.tsx`); lint y typecheck; probado en el navegador a 1024 y 1366 px, claro y oscuro.

---

## Facturas: página propia con comparación contra la OC y factura directa

- **Fecha:** 2026-12-04
- **Módulo:** `apps/web` (`features/ingresos-factura`: `pages/ingreso-factura-detail-page.tsx` nuevo en `/compras/facturas/:id`, `components/order-comparison-panel.tsx` y `lib/compare-with-order.ts` nuevos, `file-preview.tsx` (antes `invoice-file-preview.tsx`), `invoice-review-form.tsx`, `upload-invoice-intake-dialog.tsx`; se borra `invoice-intake-review-sheet.tsx`; `presupuestos/lib/budget-label.ts`), `packages/types` y `packages/api-client` (`without_purchase`, `usePurchaseRequestOrderFile`). Contrato en `BackEnd-SGIA/ENDPOINTS.md` y `TASKS/front-end.md` («Factura directa y presupuesto por área»).
- **Cambio:** la revisión deja el modal y pasa a una página como el detalle de la solicitud: a la izquierda (2/3) la tabla «Factura vs orden de compra» producto por producto (Coincide / Distinto / No está en la OC / Falta en la factura / Sin asociar, con la cifra distinta en amarillo y la diferencia de totales) y la revisión para confirmar; a la derecha, una columna fija con la factura y la OC en miniatura, que se agrandan en un diálogo. Con diferencias, confirmar pide «¿Confirmar con diferencias?». Subir pide solo el archivo (se borra `purchase-request-code-field.tsx`). Si el backend detecta la OC (única OC abierta del proveedor leído) o viene de una solicitud (`?solicitud=`) u OC (`?compra=`), la revisión la muestra fija, como el código de barra autogenerado, con «Elegir otra» / «Usar la detectada». Sin OC puesta hay que elegir una o «Sin orden de compra (factura directa)»: ya no existe «Detectar automáticamente». La lista, el inventario y los enlaces de presupuestos abren la página; `?ingreso=N` redirige. El nombre del presupuesto es el área de su carrera, también en las tarjetas de Presupuestos («Ejecución por área»).
- **Verificación:** vitest web 738 aprobadas; typecheck web y api-client; lint sin errores. Backend 867 de 868 (falla `InvoiceScanTest::test_small_photo_without_items_is_read_again_enlarged`, que ya fallaba sin estos cambios). Probado en el navegador como director: comparación de la factura 1111 contra la OC 4500000005, cambio a factura directa y diálogo de subida (no se confirmó ni se subió nada). El PDF de OC del seeder es un archivo de relleno: el visor muestra el error del lector de PDF. `@sgia/mobile` mantiene el error previo de rutas `/cuenta`.

---

## Fichas técnicas con el formato de Mantenciones y ficha de mantenimiento INACAP

- **Fecha:** 2026-12-05
- **Módulo:** `apps/web` (`features/equipos/pages/equipos-page.tsx`, `components/equipment-metrics-strip.tsx`, `components/equipment-career-list.tsx` nuevo; `mantenciones/components/maintenance-career-list.tsx` exporta sus clases de fila; `inventario/components/producto-unidades-panel.tsx`), `packages/types` (`Equipo.careerId`, `Equipo.unidades`) y `packages/api-client` (`toEquipo` lee `career_id` y los contadores; `fetchEquipmentUnitMaintenanceSheet`).
- **Problema:** `/equipos` contaba productos por su estado (decía «0 en mantención» con 4 unidades en mantención en `/mantenciones`), no tenía la vista por carrera y mostraba columnas siempre vacías (vida útil 0 %, manual «Pendiente», «Sin categoría»).
- **Cambio:** misma distribución que Mantenciones: franja de cifras por unidad (equipos, disponibles, en mantención y mantención vencida, esta con la misma consulta `maintenance_due`), lista «Por carrera» a la izquierda con barra por estado de las unidades que filtra la tabla, y columna «Unidades» en lugar de vida útil y manual (siguen en el panel de la ficha). El Excel no filtra por carrera (`/products/export` no lo admite). Botón «Ficha de mantenimiento (PDF)» por unidad (`GET /api/equipment-units/{id}/maintenance-sheet`, formulario INACAP).
- **Verificación:** vitest web 741 aprobadas (nuevo caso del filtro por carrera); typecheck y lint. Probado en el navegador a 1440 px como director: cifras iguales a Mantenciones (4 en mantención, 4 vencidas) y filtro por carrera.
- **Ajuste (mismo día): una ficha técnica por equipo.** La ficha técnica pasa a ser el formulario INACAP de cada unidad física (los 143 equipos de la demo tienen la suya). En `/equipos` cada tipo de equipo se despliega como en Inventario (chevron o «Ver fichas») y lista sus unidades (código, serie, código de inventario, ubicación, estado y última mantención) con «Ver ficha», que abre el PDF en un diálogo (`UnitSheetDialog` con `FilePreview`, hook `useEquipmentUnitSheet`) para verlo o descargarlo. El menú de la fila descarga en un PDF las fichas de todas sus unidades (`/equipment/{id}/technical-sheet`, ahora también formulario INACAP). Se borran el panel lateral antiguo (`equipment-spec-sheet.tsx`: ciclo de vida, manual S3, especificaciones), `edit-specs-dialog.tsx` y `utils/lifecycle.ts`. Verificado en el navegador (Switch Cisco desplegado y ficha de `EQP-ISD-000008-01`).
- **Ajuste (mismo día): tabla más limpia.** Se quita el botón «Ver fichas» (repetía el desplegable); toda la fila despliega sus equipos (el menú «⋯» no), encabezados «Código» y «Tipo de equipo», sin la columna «Estado operativo» (las unidades ya lo dicen y el filtro de estado sigue), ubicación más angosta y lista de unidades con código y serie en una celda y «Ver ficha» al final. A 1440 px la tabla y la lista caben sin desplazamiento horizontal.

---

## Enviar a mantención desde unidades en reparación y desde informes de novedades

- **Fecha:** 2026-12-05
- **Módulo:** `apps/web` (`mantenciones/components/start-maintenance-button.tsx` nuevo, `open-maintenance-dialog.tsx` acepta `{ id, code }`; `inventario/components/producto-unidades-panel.tsx`; `novedades/components/incident-maintenance-action.tsx` nuevo e `incident-detail-sheet.tsx`).
- **Problema:** una unidad devuelta dañada de un préstamo queda `en_reparacion` sin mantención abierta y la llave «Enviar a mantención» solo salía con la unidad `disponible`: no había cómo registrarle la mantención. El backend ya aceptaba `incident_report_id` al abrir una mantención, pero ninguna pantalla lo enviaba.
- **Cambio:** la llave aparece también en unidades `en_reparacion` sin mantención `en_curso`. El detalle de un informe abierto con equipo asociado muestra al pañolero «Enviar {código} a mantención», que abre la mantención correctiva ligada al informe (el informe pasa a `en_reparacion`); se oculta si la unidad ya tiene una en curso. Sin cambios de API.
- **Verificación:** vitest web 739 aprobadas (nuevo `novedades/incident-detail-maintenance.test.tsx` y casos en `producto-unidades-panel.test.tsx`); typecheck web y lint. En el navegador como pañolero: botón y diálogo en NV-2026-ZF39OU (no se confirmó). `@sgia/mobile` mantiene el error previo de rutas `/cuenta`.

---

## Ruta a mantención desde el préstamo: informe del profesor, aviso y botón en la devolución

- **Fecha:** 2026-12-05
- **Módulo:** `apps/web` (`prestamos/components/loan-checkin-panel.tsx`, `prestamos/lib/checkin-scan.ts`; `profesor/components/new-incident-dialog.tsx` con `prefill` y `showMyLoans`, `my-loaned-units-select.tsx` nuevo, `lib/incident-form-schema.ts` con `reported_for`; `profesor/pages/mis-novedades-page.tsx`), `apps/mobile` (`novedades/components/new-incident-form.tsx`), `packages/types` (`LoanItemUnit.open_incident_report`, `LoanCheckinItem.send_to_maintenance`, `LoanCheckinUnit.notes`, `CreateIncidentReportPayload.reported_for`, `LoanedUnit`) y `packages/api-client` (`useMyLoanedUnits`, `loanedUnitsOf`; `useCheckinLoan` también refresca mantenciones, unidades e informes). Contrato en `BackEnd-SGIA/ENDPOINTS.md` y `TASKS/front-end.md` («Mantención desde la devolución y novedades por alumno»).
- **Problema:** un equipo que fallaba durante un préstamo no tenía cómo llegar a mantención desde la devolución: el informe del profesor pedía el código a mano, el pañol no veía si había un informe abierto y la unidad dañada quedaba `en_reparacion` sin mantención registrada. Un alumno no puede hacer informes.
- **Cambio:** el informe de novedades del profesor (web y móvil) ofrece «Equipo que pediste» con sus unidades entregadas y sin devolver; si no está, se escribe el código. En la devolución cada unidad muestra «Tiene el informe de novedades NV-… abierto» o, si no tiene, «Registrar informe», que abre el formulario ya lleno (equipo, asignatura, sala y «A nombre de» con quien pidió; firma esa persona). «Enviar a mantención» está siempre junto a «Extraviado» (antes o después de escanear), no pide cajón y el backend abre la mantención correctiva ligada al informe. «Dañado» queda solo para insumos.
- **Verificación:** vitest web 742 aprobadas; typecheck web y paquetes; lint web y móvil. En el navegador: como pañolero, botones y formulario precargado en PRE-2026-8AL0NO (la sala precargada quedaba sin elegir porque las salas llegan después; el `<select>` quedó controlado); como docente, el selector lista los 3 equipos de PRE-2026-1KIHGU y llena el código. No se registró ninguna devolución ni informe. Backend 874 de 875 (falla `InvoiceScanTest::test_small_photo_without_items_is_read_again_enlarged`, que ya fallaba). `@sgia/mobile` mantiene el error previo de rutas `/cuenta`; la app móvil no se probó en un dispositivo.

---

## Mostrador: prestar una unidad específica escaneando su código

- **Fecha:** 2026-12-05
- **Módulo:** `apps/web` (`prestamos/pages/mostrador-prestamos-page.tsx`, `mostrador-prestamos-page.test.tsx`). Sin cambios de API: usa `GET /api/equipment-units/by-code/{code}` y `items[].unit_ids` de `POST /api/loans/checkout`, que ya existían.
- **Problema:** el lector del préstamo presencial solo reconocía el código del producto (`EQP-II-000006`); el de una unidad (`EQP-II-000006-01`) daba «Código no identificado», así que no se podía elegir qué unidad se entregaba.
- **Cambio:** si el código no es de un producto, se busca la unidad: si está disponible entra a la lista con su código y se envía en `unit_ids`; si no, avisa su estado («… no se puede prestar: está de baja.»). Una línea es por código general (cantidad con + y −, el backend elige la unidad) o por unidades elegidas (la cantidad es cuántas se escanearon); no se mezclan en el mismo producto.
- **Verificación:** vitest web 743 aprobadas (nuevo caso en el mostrador); typecheck y lint web. En el navegador como pañolero: `EQP-II-000002-03` entra como unidad elegida y `EQP-II-000006-01` (proyector retirado de la demo) se rechaza por estar de baja. No se registró la entrega.
- **Ajuste (mismo día): unidades plegadas.** Con muchas unidades elegidas la tabla se llenaba de códigos. Ahora la línea muestra el código general con un chevron (como Inventario) y las unidades se ven al desplegarla, en una fila aparte que hace salto de línea.
- **Ajuste (mismo día): quitar una unidad.** Cada unidad desplegada tiene una × («Quitar la unidad …») que la saca de la lista y baja la cantidad; si era la última, se va la línea.

## Inventario sin borrado de productos

- **Fecha:** 2026-12-06
- **Módulo:** `apps/web` (`inventario/pages/productos-list-page.tsx`, `inventario/components/inventario-table.tsx`, `auth/types/roles.ts`), `packages/api-client` (`products`). Rompe contrato: el backend quitó `DELETE /api/products/{id}` (`405`).
- **Cambio:** un producto nunca se elimina, solo se desactiva (`PATCH /api/products/{id}/status`). Se quitaron el botón «Eliminar producto», su confirmación, el permiso `deleteProduct` y `deleteProducto`/`useDeleteProducto`.
- **Verificación:** vitest de inventario, typecheck y lint web.

## Marca, modelo y equipos montados en maquetas

- **Fecha:** 2026-12-06
- **Módulo:** `packages/types` (`producto.ts`, `unidad.ts`), `packages/api-client` (`units`, `room-map`), `apps/web` (`inventario/components/producto-form-dialog.tsx`, `maqueta-equipos-dialog.tsx`, `producto-unidades-panel.tsx`, `unidad-status-badge.tsx`, `reportes/catalog.ts`). Contrato en `BackEnd-SGIA/docs/maqueta-componentes.md`.
- **Cambio:** el formulario de producto tiene «Marca» y «Modelo» (opcionales, `brand`/`model`); salen en las fichas PDF. Nuevo estado de unidad «En maqueta». En la ficha de una maqueta, cada unidad tiene «Equipos de la maqueta»: lista los equipos montados (con marca y modelo) para quitarlos y busca unidades de equipo disponibles para montarlas (`POST/DELETE /api/equipment-units/{id}/components`). La tabla de unidades muestra en qué maqueta está un equipo montado.
- **Verificación:** vitest web 748 + 3 nuevas (`maqueta-equipos-dialog.test.tsx`); typecheck y lint web. En el navegador como director: marca Fluke y modelo 1507 guardados en el Megóhmetro; montado `EQP-TAR-000004-01` en `MAQ-ISD-000001-01` (quedó en el cajón de la maqueta y en su hoja de vida) y quitado de nuevo.
- **Ajuste (mismo día): formulario por tipo e insumos en maquetas.** El alta empieza eligiendo el tipo (tarjetas Insumo / Equipo / Maqueta) y los campos cambian: insumo con marca, modelo, código de barra, código de activo, Oracle y stock; equipo con marca, modelo, Oracle y unidades a crear (sin código de barra: lo llevan sus unidades); maqueta sin marca, modelo, Oracle ni stock mínimo (las construye INACAP) y con «Maquetas a crear»: una tarjeta por maqueta, cada una con sus equipos (unidades disponibles, una unidad elegida no se ofrece en las otras) e insumos con cantidad (`units[i].component_unit_ids` y `units[i].supplies`). La ficha de cada unidad de maqueta pasa a «Equipos e insumos de la maqueta» (`POST/DELETE /api/equipment-units/{id}/supplies`: el insumo sale del stock y vuelve al quitarlo). Componentes nuevos: `maqueta-piezas-picker.tsx`, `maqueta-piezas-list.tsx`, `maquetas-a-crear.tsx`. Verificación: vitest web 750 (nuevos `producto-form-tipos.test.tsx` y el diálogo con insumos), typecheck y lint; en el navegador se armaron dos maquetas con equipo e insumo sin guardar (la segunda no ofrece el equipo de la primera).
- **Ajuste (mismo día): insumos gastados y código de activo por unidad.** Al quitar un insumo de una maqueta se elige «Volver al stock» o «Se gastaron» (`QuitarInsumoDialog`; `POST /api/equipment-units/{id}/supplies/{supplyId}/remove` con `outcome`), y queda en la hoja de vida. El código de activo pasa a ser solo de equipos y maquetas: se quitó del formulario de insumos y del alta rápida desde factura; el alta de un equipo lo asigna a todas sus unidades (-01, -02) y cada tarjeta de «Maquetas a crear» tiene el suyo (`units[i].codigo_activo`). Verificación: vitest web 750, typecheck y lint; en el navegador el campo aparece en equipo y en cada maqueta, no en insumo.

## Préstamos en curso (cola, aceptados, entregados y por devolver)

- **Fecha:** 2026-12-06
- **Módulo:** `apps/web` (`prestamos/pages/prestamos-en-curso-page.tsx`, `prestamos-menu-page.tsx`, `app.tsx`, `auth/types/roles.ts`), `packages/api-client` (`loans`).
- **Cambio:** la cola de solicitudes y «Préstamos preparados» se unen en `/prestamos/en-curso`: fichas como las de la cola y pestañas por estado (`?vista=cola|aceptados|entregados|por-devolver`). Cola: Rechazar o «Revisar y aceptar» (misma revisión y cambio de elementos). Aceptados: Entregar (diálogo de entrega con cambios de último minuto). Entregados (en plazo) y Por devolver (todos sin devolver, vencidos incluidos), remotos y presenciales: Devolver abre el panel de escaneo del mostrador en un diálogo. `/prestamos/cola` y `/prestamos/preparados` redirigen a su pestaña; el menú tiene una sola tarjeta. El cliente ahora lee `is_overdue` del backend como atraso (antes los vencidos no se distinguían en la lista).
- **Verificación:** vitest web 755, typecheck y lint web. En el navegador como pañolero: la redirección desde la cola, los conteos por pestaña (Entregados 9 / Por devolver 13) y el diálogo de devolución.

## Reserva de unidades por horario en la entrega

- **Fecha:** 2026-12-06
- **Módulo:** `packages/types` (`LoanReviewItem.missing_units`), `apps/web` (`prestamos/components/loan-review-dialog.tsx`). Contrato en `BackEnd-SGIA/docs/reserva-por-horario.md`.
- **Cambio:** el backend reserva las unidades por horario con margen de 30 minutos (aprobar ya no las deja `prestado`). Al entregar, si una unidad asignada aún no vuelve al pañol, el diálogo lo avisa («Aún no vuelve al pañol: …») y la propuesta ya trae otra unidad disponible; sin reemplazo, la entrega queda bloqueada por el faltante.
- **Verificación:** vitest web 756 (nuevo caso en `prestamos-en-curso-page.test.tsx`), typecheck y lint web.

## Analítica: solo «Nuevo gráfico» para crear gráficos

- **Fecha:** 2026-12-06
- **Módulo:** `apps/web` (`dashboard/pages/dashboard-page.tsx`; se borran `components/widget-palette-drawer.tsx` y `components/drag-ghost-preview.tsx`).
- **Cambio:** se quita el catálogo de widgets: el botón «Abrir catálogo de widgets» (encabezado y panel vacío), «Ver catálogo» en modo edición, el panel lateral, la zona de soltado destacada y el arrastre de formas nuevas. Los gráficos se crean solo con «Nuevo gráfico», que ahora muestra el contador (n/9). El modo edición queda para reordenar arrastrando, y reordenar ya no se bloquea al llegar a 9 gráficos.
- **Verificación:** vitest web 751, typecheck web y lint de `dashboard`.

## Demo pública: login sin accesos rápidos y «Cambiar rol» con clave

- **Fecha:** 2026-12-07
- **Módulo:** `apps/web` (`features/auth/lib/demo-accounts.ts`, `hooks/use-demo-login.ts`, `components/demo-role-switcher.tsx`, `context/auth-context.tsx`, `pages/login.tsx`, `vite-env.d.ts`, `.env.example`), `packages/api-client/src/http.ts` — `docs/accesos-demo.md`
- **Problema:** para la defensa, el sitio de AWS es público: los botones «Entrar como» del login y la clave compilada en el JS (`VITE_DEMO_LOGIN_PASSWORD`) dejaban entrar a cualquiera. Además, cambiar de cuenta revocaba el token antes de probar la clave nueva: una clave equivocada cerraba la sesión.
- **Qué cambia:** el login queda solo con correo y contraseña. El botón «Cambiar rol» lo ve el administrador; la primera vez pide la clave de demostración y la guarda solo en memoria (se olvida al recargar o cerrar sesión). `switchAccount` entra primero con la cuenta nueva y después revoca el token anterior; un 401 de `/login` ya no cierra la sesión.
- **Verificación:** vitest, typecheck y lint web (ver commit).

## Reportes: «Enviar por correo» y «Cambiar rol» por rol

- **Fecha:** 2026-12-07
- **Módulo:** `apps/web` (`features/reportes/pages/reportes-page.tsx`, `lib/subscription.ts` `emailPeriod`; `features/auth/lib/demo-accounts.ts`, `components/demo-role-switcher.tsx`), `packages/api-client` (`sendReportEmail`, `useSendReportEmail`, `useUsers` con `enabled`), `packages/types` (`SendReportEmailPayload`).
- **Qué cambia:** en `/reportes`, junto a «Descargar Excel», **«Enviar por correo»** manda ya el reporte de la pantalla (mismos filtros y período) al correo del usuario (`POST /api/me/reports/email`), sin crear suscripción; se deshabilita si el servidor no tiene correo configurado. «Cambiar rol» encuentra cada cuenta por su rol (la más antigua de ese rol), así sigue funcionando si se cambia el correo de una cuenta de demostración.
- **Verificación:** vitest web 749 (nuevos casos en `reportes-page.test.tsx` y `demo-role-switcher.test.tsx`), typecheck y lint web.

## «Cambiar rol» para la presentación: nombres, otras cuentas y teclado

- **Fecha:** 2026-12-07
- **Módulo:** `apps/web` (`features/auth/components/demo-role-switcher.tsx`, `lib/demo-accounts.ts`; `layouts/use-global-shortcuts.ts` exporta `isTyping`) — `docs/accesos-demo.md`
- **Qué cambia:** el botón muestra iniciales, nombre y rol de quien está conectado (sin desenfoque ni sombra, como pide «Trazo»). El menú lista las cuatro cuentas principales con nombre, rol y correo, y «Otras cuentas» con el resto de los usuarios activos. `R` abre el menú y `1`–`4` cambian directo.
- **Verificación:** vitest web 750 (casos nuevos de teclado y otras cuentas), typecheck y lint. Recorrido local en Chromium: `R` abre el menú, `2` entra como director sin pasar por el login; a 375 px el botón muestra nombre y rol.

## Login en dos columnas con la foto de la Sede Temuco

- **Fecha:** 2026-12-09
- **Módulo:** `apps/web` (`features/auth/pages/login.tsx`; `assets/login/sede-temuco.jpg`, `inacap-logo.png`).
- **Qué cambia:** en pantallas grandes el login se divide en dos: a la izquierda la foto de la sede con el logo de INACAP, «SGIA» y el nombre del sistema; a la derecha el formulario. En pantallas chicas la foto se oculta y la marca va sobre el formulario. Campos y botón más grandes (`h-10`, `size="lg"`), se quitan la etiqueta de sede y la lista de roles autorizados, y se agrega la nota para recuperar la contraseña con el administrador.
- **Verificación:** `login.test.tsx`, typecheck y lint web.

## Logo SGIA animado al iniciar sesión

- **Fecha:** 2026-12-09
- **Módulo:** `apps/web` (`features/auth/components/sgia-logo-loader.tsx`, `sgia-logo.ts`, `protected-route.tsx` `LoadingScreen`; `hooks/use-login-splash.ts`; `context/auth-context.tsx` `login`).
- **Qué cambia:** la pantalla de carga de sesión reemplaza el ícono pulsante y el spinner por el logo SGIA: la marca de INACAP en 3D (`assets/login/inacap-logo.png` extruido: frente rojo #D52D12 con la ranura, tapa, costado y la barra blanca hundida) y «SGIA» también en 3D (extruido 2.5 hacia arriba a la derecha en `--ink-muted`: un solo contorno precalculado, `WORDMARK_EXTRUSION`, en vez de copias que bajaban la animación de 61 a 34 cuadros por segundo), con el alto de la ranura y la base del frente. Los contornos se dibujan escalonados (1650 ms), se rellenan en 1900–2500 ms, se mantienen hasta 3300 ms y se desvanecen hasta 3700 ms; luego se repite. El texto son contornos de Geist 500 con las superposiciones fusionadas, no texto vivo. Botones Pausar/Reproducir y Repetir abajo a la derecha. Un solo `requestAnimationFrame` que se detiene con la pestaña oculta, fuera de pantalla o en pausa; con movimiento reducido muestra el logo relleno y desactiva los botones. Al iniciar sesión el logo se ve con «Iniciando sesión…» 2,8 s (`LOGIN_SPLASH_MS` = `FILLED_AT` + 300: 2,5 s hasta quedar relleno y 0,3 s quieto) antes de mostrar Inicio; al abrir la app solo aparece mientras se verifica la sesión, como antes.
- **Verificación:** vitest (`sgia-logo-loader.test.tsx`, `use-login-splash.test.ts`), typecheck y lint web. En Chromium con `admin@sgia.cl`: tras «Acceder» el logo se ve en `/` de 0,44 s a 2,98 s y queda relleno antes de Inicio; también revisado en tema claro a 375 px.

## google-services.json fuera del repo

- **Fecha:** 2026-12-09
- **Módulo:** `apps/mobile` (`app.config.js`, `app.json`, `.gitignore`).
- **Qué cambia:** `google-services.json` (Firebase, con la clave de API de Android) deja de estar en el repo, que es público, y queda ignorado por git. `app.config.js` toma la ruta de `GOOGLE_SERVICES_JSON`, una variable de EAS de tipo archivo, y en local usa el archivo de `apps/mobile`. La clave ya publicada quedó restringida en Google Cloud a `com.inacap.sgia` con su SHA-1.
- **Verificación:** `expo config` resuelve `android.googleServicesFile` al archivo local sin la variable y a la ruta de la variable con ella; lint de `app.config.js`.

## Ajustes de visualización en la app móvil

- **Fecha:** 2026-12-09
- **Módulo:** `apps/mobile` (`features/ajustes/display-prefs.tsx`, `features/cuenta/components/display-settings.tsx`, `components/ui/segmented-field.tsx`, `hooks/use-theme.ts`, `components/themed-text.tsx`).
- **Qué cambia:** «Mi cuenta» suma la sección «Visualización»: tema (Sistema, Claro, Oscuro; también cambia teclado y selectores nativos con `Appearance.setColorScheme`), tamaño de texto (Normal, Grande ×1,15, Muy grande ×1,3, sobre `ThemedText`) y «Reducir animaciones» (se suma al ajuste del sistema: saludo, menú inferior, splash y logo del login). Se guardan en el dispositivo (SecureStore; `localStorage` en web) y la app no se dibuja hasta leerlos.
- **Verificación:** typecheck y lint móvil.

## Login móvil como el web y logo animado al entrar

- **Fecha:** 2026-12-09
- **Módulo:** `apps/mobile` (`features/auth/login-screen.tsx`, `sgia-logo-loader.tsx`, `use-login-splash.ts`, `auth-context.tsx`, `app/_layout.tsx`, `components/ui/field.tsx`); `packages/design-tokens` (`sgia-logo.ts`, movido desde `apps/web/src/features/auth/components/`).
- **Qué cambia:** el login móvil sigue al web en pantallas chicas (sin la foto de la sede): logo de INACAP con «SGIA», «Iniciar sesión», campos «Correo institucional» y «Contraseña» con iconos, validación del formato del correo, botón «Acceder» y nota para recuperar la contraseña; sin tarjeta ni etiqueta de sede. Al iniciar sesión se ve el logo SGIA animado 2,8 s con «Iniciando sesión…», y mientras se verifica la sesión al abrir la app, con «Verificando sesión…». El logo vive en `@sgia/design-tokens` para web y móvil; `svgPathLength` calcula el largo de cada contorno porque react-native-svg no soporta `pathLength` fuera de la web. Sin botones de pausa (dura menos de 3 s).
- **Verificación:** vitest web (`sgia-logo-loader.test.tsx`, con `svgPathLength`), typecheck y lint web y móvil, bundle de Android.

## Escáner de códigos en Novedades y aviso sin conexión (móvil)

- **Fecha:** 2026-12-09
- **Módulo:** `apps/mobile` (`features/novedades/components/code-scanner.tsx`, `new-incident-form.tsx`; `features/conexion/`; `app.json`).
- **Qué cambia:** el código del equipo del informe se puede escanear con la cámara (`expo-camera`, Code128/Code39/QR); bajo el campo se muestra el equipo encontrado con `GET /api/equipment-units/by-code/{code}` o un aviso si no existe. Sin internet (`@react-native-community/netinfo` conectado al `onlineManager` de TanStack Query) aparece arriba «Sin conexión a internet — Reintentando…», las consultas y envíos se pausan y retoman al volver, y los botones de enviar (login, solicitud, informe, factura, contraseña) se bloquean con «Sin conexión. Podrás enviar cuando vuelva la señal.» (REQ-NF-04).
- **Verificación:** typecheck y lint móvil, bundle de Android.

## Avisos push de informes y devoluciones en la app móvil; push del director

- **Fecha:** 2026-12-09
- **Módulo:** `apps/mobile` (`app/(app)/_layout.tsx`, `features/notifications/use-push-notifications.ts`); contrato en `BackEnd-SGIA/TASKS/front-end.md` («Push de informes de novedades y de devolución»).
- **Qué cambia:** el director (DIR-01) también registra su dispositivo para push (antes solo el docente), así recibe las alertas de stock y los informes de novedades nuevos. El docente recibe push cuando su informe cambia de estado y cuando se registra la devolución que cierra su préstamo; tocar un aviso `incident_report` abre «Novedades». El director no navega al tocar (no tiene esas pantallas). En Expo Go no llegan push en Android: se prueban con el APK de `eas build --profile preview`.
- **Verificación:** typecheck y lint móvil; backend con tests de `LoanReturnTest` e `IncidentReportTest`.


## «Solicitar equipo»: clase y horario primero, pañol al final

- **Fecha:** 2026-12-09
- **Módulo:** `apps/mobile` (`app/(app)/solicitar.tsx`).
- **Qué cambia:** el orden pasa a Clase y horario (carrera, asignatura, sala, fecha, bloque) → catálogo → solicitud → Pañol. La carrera asigna su pañol (`careers.storeroom_id`), que define las existencias del catálogo; el selector de pañol queda al final con «Pañol de {carrera}» o, si se cambió, «{carrera} se atiende en el {pañol}». Se mantiene la confirmación al enviar a otro pañol.
- **Verificación:** typecheck y lint móvil, bundle de Android.

## «Solicitar equipo»: hora de inicio y término escritas a mano

- **Fecha:** 2026-12-09
- **Módulo:** `apps/mobile` (`app/(app)/solicitar.tsx`).
- **Qué cambia:** el «Bloque horario» fijo de 90 min (7 opciones) pasa a dos campos de texto, «Hora de inicio» y «Hora de término», que se escriben con el teclado. Aceptan «8:30», «0830» u «08:30» y al salir del campo quedan como `HH:MM` (`toHHMM`); al enviar se exige el formato y que el término sea posterior al inicio. Se envía `start_time`/`end_time`, que el backend ya aceptaba (sin cambios de API); la web del profesor ya pedía inicio y término.
- **Verificación:** typecheck y lint móvil, bundle de Android; `toHHMM` probado con 13 casos (formatos válidos, 24:00, minutos 60, vacío, letras).

## Administración: «Pañoles» pasa a «Salas y pañoles»

- **Fecha:** 2026-12-09
- **Módulo:** `apps/web` (`features/administracion`, `features/ubicaciones/components/location-form-dialog.tsx`, `layouts/nav-config.ts`).
- **Qué cambia:** el menú del administrador (`/panoles`) se llama «Salas y pañoles». La misma página suma «Ver usuarios» en cada pañol (`GET /api/users?storeroom_id=`) y una tabla de todas las salas (búsqueda, tipo, paginada de a 50) con «Nueva sala» y editar, usando el formulario de Ubicaciones con un selector de pañol que solo aparece aquí. El backend ahora acepta `AD-01` en `POST`/`PATCH /api/locations`; eliminar salas sigue siendo solo `DIR-01`.
- **Verificación:** typecheck, lint y vitest web (un test de préstamos se pasó del tiempo en la corrida completa y pasa solo); `php artisan test` (907) y pint; revisado en el navegador con `admin@sgia.cl`.
