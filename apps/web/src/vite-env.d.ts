/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Clave sembrada en desarrollo: «Cambiar rol» no la pide. Solo se lee en `vite dev` (docs/accesos-demo.md). */
  readonly VITE_DEV_QUICK_LOGIN_PASSWORD?: string;
}
