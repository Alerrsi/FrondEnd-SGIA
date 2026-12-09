import { FILLED_AT } from '@sgia/design-tokens';
import { useSyncExternalStore } from 'react';

/** Tiempo que se ve el logo al iniciar sesión, como en la web: 2,5 s hasta quedar relleno y 0,3 s quieto. */
export const LOGIN_SPLASH_MS = FILLED_AT + 300;

let active = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

/** Lo llama `login` justo antes de marcar la sesión como iniciada. */
export function startLoginSplash() {
  active = true;
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => {
    active = false;
    emit();
  }, LOGIN_SPLASH_MS);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** `true` durante `LOGIN_SPLASH_MS` desde el último inicio de sesión; al abrir la app no se muestra. */
export function useLoginSplash(): boolean {
  return useSyncExternalStore(subscribe, () => active);
}
