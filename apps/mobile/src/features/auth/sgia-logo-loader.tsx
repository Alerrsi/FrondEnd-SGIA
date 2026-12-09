import {
  FILLED_AT,
  LOGO_VIEWBOX,
  MARK_FACES,
  WORDMARK_BACK_DELAY,
  WORDMARK_DEPTH,
  WORDMARK_EXTRUSION,
  WORDMARK_GLYPHS,
  logoFrame,
  svgPathLength,
} from '@sgia/design-tokens';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { useReduceMotion } from '@/features/ajustes/display-prefs';
import { useTheme } from '@/hooks/use-theme';
import { spacing } from '@/theme';

/** Instante con el logo completo y relleno (fijo con «Reducir animaciones»). */
const HOLD_MS = FILLED_AT + 300;
const STROKE = 0.095;
const [VB_W, VB_H] = LOGO_VIEWBOX.split(' ').slice(2).map(Number) as [number, number];

// Largos de cada contorno, una sola vez: react-native-svg no soporta `pathLength` en Android/iOS.
const FACES = MARK_FACES.map((face) => ({ ...face, length: svgPathLength(face.d) }));
const GLYPHS = WORDMARK_GLYPHS.map((glyph) => ({ ...glyph, length: svgPathLength(glyph.d) }));

/**
 * Logo SGIA animado del login web (`apps/web/.../sgia-logo-loader.tsx`): los contornos se dibujan, se rellenan y el
 * ciclo se repite cada 3,7 s mientras se muestre. Un `requestAnimationFrame` con estado: el loader dura ~3 s.
 */
export function SgiaLogoLoader({ message }: { message: string }) {
  const theme = useTheme();
  const reduced = useReduceMotion();
  const { width } = useWindowDimensions();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed(now - start);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  const frame = logoFrame(reduced ? HOLD_MS : elapsed);
  const logoWidth = Math.min(width * 0.84, 420);
  const stroke = (length: number, delay: number) => ({
    stroke: theme.ink,
    strokeWidth: STROKE,
    strokeDasharray: [length, length],
    strokeDashoffset: length * (1 - frame.drawn(delay)),
  });

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Svg
        viewBox={LOGO_VIEWBOX}
        width={logoWidth}
        height={(logoWidth * VB_H) / VB_W}
        accessibilityRole="image"
        accessibilityLabel="Logo de SGIA"
      >
        <G opacity={frame.groupOpacity}>
          <G opacity={frame.outlineOpacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {FACES.map((face) => (
              <Path key={face.id} d={face.d} {...stroke(face.length, face.delay)} />
            ))}
            {GLYPHS.map((glyph) => (
              <Path
                key={`back-${glyph.char}`}
                d={glyph.d}
                transform={`translate(${WORDMARK_DEPTH} ${-WORDMARK_DEPTH})`}
                {...stroke(glyph.length, glyph.delay + WORDMARK_BACK_DELAY)}
              />
            ))}
            {GLYPHS.map((glyph) => (
              <Path key={glyph.char} d={glyph.d} {...stroke(glyph.length, glyph.delay)} />
            ))}
          </G>
          <G opacity={frame.fillOpacity}>
            {FACES.map((face) => (
              <Path key={face.id} d={face.d} fill={face.fill} />
            ))}
            <Path d={WORDMARK_EXTRUSION} fill={theme.inkMuted} />
            {GLYPHS.map((glyph) => (
              <Path key={glyph.char} d={glyph.d} fill={theme.ink} />
            ))}
          </G>
        </G>
      </Svg>
      <ThemedText variant="codeSmall" tone="inkMuted" accessibilityLiveRegion="polite">
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl, paddingHorizontal: spacing.lg },
});
