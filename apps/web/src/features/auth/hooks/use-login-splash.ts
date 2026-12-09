import { useEffect, useReducer } from 'react';

import { FILLED_AT } from '../components/sgia-logo';

/** Tiempo que se ve el logo al iniciar sesión: 2,5 s hasta quedar relleno y 0,3 s quieto al final. */
export const LOGIN_SPLASH_MS = FILLED_AT + 300;

let splashUntil = 0;

/** Lo llama `login` justo antes de marcar la sesión como iniciada. */
export function startLoginSplash() {
  splashUntil = performance.now() + LOGIN_SPLASH_MS;
}

/** `true` durante `LOGIN_SPLASH_MS` desde el último inicio de sesión; al abrir la app no se muestra. */
export function useLoginSplash(): boolean {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const left = splashUntil - performance.now();

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(rerender, left);
    return () => clearTimeout(id);
  });

  return left > 0;
}
