import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export type ThemeMode = 'system' | 'light' | 'dark';

/** Ajustes de visualización de la pestaña «Cuenta»: se guardan en el dispositivo, no en la cuenta. */
export interface DisplayPrefs {
  themeMode: ThemeMode;
  /** Multiplica la escala de texto «Trazo» (se suma al tamaño de texto del sistema). */
  textScale: number;
  /** Quita las animaciones aunque el sistema no lo pida. */
  reduceMotion: boolean;
}

export const TEXT_SCALES = [
  { value: 1, label: 'Normal' },
  { value: 1.15, label: 'Grande' },
  { value: 1.3, label: 'Muy grande' },
] as const;

const DEFAULTS: DisplayPrefs = { themeMode: 'system', textScale: 1, reduceMotion: false };
const KEY = 'sgia_display_prefs';

// SecureStore no existe en web: ahí se usa localStorage, como el token (`config/api.ts`).
const storage =
  Platform.OS === 'web'
    ? { get: async () => localStorage.getItem(KEY), set: async (value: string) => localStorage.setItem(KEY, value) }
    : { get: () => SecureStore.getItemAsync(KEY), set: (value: string) => SecureStore.setItemAsync(KEY, value) };

export function parsePrefs(raw: string | null): DisplayPrefs {
  try {
    const saved = JSON.parse(raw ?? '{}') as Partial<DisplayPrefs>;
    return {
      themeMode: (['system', 'light', 'dark'] as const).find((mode) => mode === saved.themeMode) ?? DEFAULTS.themeMode,
      textScale: TEXT_SCALES.find((scale) => scale.value === saved.textScale)?.value ?? DEFAULTS.textScale,
      reduceMotion: saved.reduceMotion === true,
    };
  } catch {
    return DEFAULTS;
  }
}

interface DisplayPrefsValue extends DisplayPrefs {
  update: (patch: Partial<DisplayPrefs>) => void;
}

const DisplayPrefsContext = createContext<DisplayPrefsValue>({ ...DEFAULTS, update: () => undefined });

/** `children` no se monta hasta leer los ajustes guardados, para no pintar un tema y cambiar al otro. */
export function DisplayPrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<DisplayPrefs | null>(null);

  useEffect(() => {
    storage.get().then(parsePrefs, () => DEFAULTS).then(setPrefs);
  }, []);

  // Teclado, selector de fecha y alertas nativas siguen el tema elegido, no solo las pantallas.
  useEffect(() => {
    if (prefs && Platform.OS !== 'web') Appearance.setColorScheme(prefs.themeMode === 'system' ? 'auto' : prefs.themeMode);
  }, [prefs]);

  if (!prefs) return null;

  const update = (patch: Partial<DisplayPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    void storage.set(JSON.stringify(next)).catch(() => undefined);
  };

  return <DisplayPrefsContext.Provider value={{ ...prefs, update }}>{children}</DisplayPrefsContext.Provider>;
}

export function useDisplayPrefs(): DisplayPrefsValue {
  return useContext(DisplayPrefsContext);
}

/** Reducir animaciones: lo pide el sistema o el ajuste de la app. */
export function useReduceMotion(): boolean {
  const system = useReducedMotion();
  return useDisplayPrefs().reduceMotion || system;
}
