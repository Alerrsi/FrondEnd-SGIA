import NetInfo from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

// TanStack Query sigue la red del teléfono: sin conexión pausa consultas y envíos, y los retoma al volver.
// Estado desconocido (`null`) cuenta como conectado, para no bloquear de más.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false && state.isInternetReachable !== false)),
);

/** `false` cuando el teléfono no tiene internet (REQ-NF-04). */
export function useOnline(): boolean {
  return useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
  );
}
