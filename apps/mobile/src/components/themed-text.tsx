import { Text, type TextProps } from 'react-native';

import { useDisplayPrefs } from '@/features/ajustes/display-prefs';
import { useTheme } from '@/hooks/use-theme';
import { MUTED_VARIANTS, type, type ThemeColor, type TypeVariant } from '@/theme';

export type ThemedTextProps = TextProps & {
  /** Paso de la escala «Trazo» (`src/theme/typography.ts`). */
  variant?: TypeVariant;
  /** Color de la paleta; por defecto tinta (o secundario en `subtitle` y `secondary`). */
  tone?: ThemeColor;
};

export function ThemedText({ style, variant = 'body', tone, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const { textScale } = useDisplayPrefs();
  const color = theme[tone ?? (MUTED_VARIANTS.includes(variant) ? 'inkMuted' : 'ink')];
  const { fontSize, lineHeight } = type[variant];
  // «Tamaño de texto» de Cuenta → Visualización; el del sistema se suma aparte (allowFontScaling).
  const scaled = textScale === 1 ? null : { fontSize: fontSize * textScale, lineHeight: lineHeight * textScale };
  return <Text style={[type[variant], scaled, { color }, style]} {...rest} />;
}
