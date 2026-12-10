# Accesos de demostración por rol

**Estado: implementado (noviembre 2026; revisado en diciembre de 2026).** Rama `feat/accesos-demo`. Solo frontend web. Lo pidió el usuario para la presentación: «añade un botón para acceder fácilmente a cada rol con fines de presentar más ágilmente».

## Problema

En la presentación se recorren los cuatro roles (AD-01, DIR-01, PAN-01, PRO-01). Hoy hay que cerrar sesión y escribir correo y contraseña cada vez. Los «Accesos rápidos de prueba» del login solo existen en `vite dev` y solo rellenan el formulario; en el despliegue de AWS (build de producción) no aparecen.

## Decisiones

Revisadas en diciembre de 2026 para el despliegue de la defensa: el sitio es público y nadie sin la clave debe poder entrar.

| # | Decisión |
|---|---|
| 1 | **Login sin accesos rápidos.** Ni en `vite dev` ni en un build: solo correo y contraseña. |
| 2 | **Dentro de la app:** botón flotante «Cambiar rol» (abajo a la derecha, en `AppLayout`) con las iniciales, el nombre y el rol de quien está conectado. Abre un menú con las cuatro cuentas principales (nombre, rol y correo, la actual marcada) y, debajo, «Otras cuentas» (el resto de los usuarios activos: pañoleros y directores de cada área, docentes). Al elegir, entra con esa cuenta y lleva a Inicio. |
| 3 | **Quién lo ve:** el administrador (AD-01). La primera vez pide la «Clave de demostración» y, si entra, la guarda **solo en memoria** de esa pestaña; desde ahí las otras cuentas también ven el botón y cambian sin escribirla. Se olvida al recargar o al cerrar sesión. En `vite dev` parte de `VITE_DEV_QUICK_LOGIN_PASSWORD` y no la pide. |
| 4 | **La clave nunca va en el JavaScript publicado** (se retiró `VITE_DEMO_LOGIN_PASSWORD`). En el despliegue de AWS, `DemoSeeder` siembra todas las cuentas con `SEED_ADMIN_PASSWORD` (en `~/.config/sgia-aws/secrets.env`), que solo conoce quien despliega. |
| 5 | **Cambio de cuenta sin perder la sesión:** `switchAccount` del `AuthProvider` entra primero con la cuenta nueva (`POST /api/login`, con un almacén temporal del token) y solo si funciona revoca el token anterior (`POST /api/logout`), guarda el nuevo y vacía la caché. Con una clave equivocada, la sesión actual sigue y el diálogo muestra el error: un 401 de `/login` ya no cierra la sesión (`packages/api-client/src/http.ts`). |
| 7 | **Teclado para la presentación:** `R` abre el menú (fuera de campos y sin modal abierto) y, dentro, `1` a `4` entran directo con Administrador, Director, Pañolero y Docente (cada tecla va en su ítem con `Kbd`). No se usa `Alt`+número: en Linux el navegador lo toma para cambiar de pestaña. |
| 6 | **Una cuenta por rol, encontrada por rol.** El administrador trae los usuarios activos (`GET /api/users`) y, por rol, usa la cuenta más antigua (la sembrada primero: `admin@sgia.cl`, el director `davidrubilar0106@gmail.com`, `panol@sgia.cl` y el docente `alerrsi2005@gmail.com`, desde dic 2026), aunque se le haya cambiado el correo. La lista se recuerda en memoria como la clave; sin ella (vite dev, otras cuentas) se usan esos correos por defecto. |

## Componentes

- `features/auth/lib/demo-accounts.ts`: cuentas, `demoLoginPassword()` y `rememberDemoPassword()` (memoria).
- `features/auth/context/auth-context.tsx`: `switchAccount(payload)`; `logout` olvida la clave.
- `features/auth/hooks/use-demo-login.ts`: `enterAs(cuenta, clave?)`, visibilidad, aviso y navegación a Inicio.
- `features/auth/components/demo-role-switcher.tsx`: botón flotante con menú (Radix `DropdownMenu`) y diálogo de la clave.
- `vite-env.d.ts` y `apps/web/.env.example`: `VITE_DEV_QUICK_LOGIN_PASSWORD`.

## Fases

1. [x] Plan y documentos.
2. [x] Implementación con tests (nov 2026: login que entra directo y selector).
3. [x] Despliegue en AWS y prueba real de los cuatro roles (nov 2026).
4. [x] Revisión de dic 2026: login sin accesos, clave pedida una vez al administrador y guardada en memoria, cambio de cuenta que no pierde la sesión ante una clave equivocada.

## Prueba real (2026-11-25)

Chromium headless por CDP contra el despliegue de AWS (`SGIA_DEMO=1`, datos de `RealisticDemoSeeder`), 9/9: el login muestra los cuatro botones; un clic en «Pañolero» entra como PAN-01; el botón flotante muestra el rol actual; los cambios a Director, Administrador, Docente y Pañolero devuelven el rol correcto en `/api/me`, muestran el menú de ese rol, dejan el token anterior en 401 y no pasan por `/login`. «Director de carrera» se cortaba en la grilla del login: se usa «Director».

## Fuera de alcance

- App móvil (el docente usa la web o la app con su login normal).
- Cuentas de demostración configurables desde el backend.
