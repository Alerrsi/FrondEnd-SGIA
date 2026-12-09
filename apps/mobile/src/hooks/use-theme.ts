import { palettes, type ThemeName, type ThemePalette } from '@/theme';
import { useDisplayPrefs } from '@/features/ajustes/display-prefs';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Paleta «Trazo» del tema elegido en «Cuenta → Visualización» (por defecto, el del sistema). */
export function useTheme(): ThemePalette {
  return palettes[useThemeName()];
}

export function useThemeName(): ThemeName {
  const { themeMode } = useDisplayPrefs();
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  return themeMode === 'system' ? system : themeMode;
}
