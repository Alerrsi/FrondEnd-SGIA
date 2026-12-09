import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { useMediaQuery } from '@/lib/use-media-query';
import {
  FILLED_AT,
  LOGO_VIEWBOX,
  MARK_FACES,
  WORDMARK_BACK_DELAY,
  WORDMARK_DEPTH,
  WORDMARK_EXTRUSION,
  WORDMARK_GLYPHS,
  logoFrame,
} from '@sgia/design-tokens';

/** Instante del ciclo con el logo completo y relleno (se muestra fijo con movimiento reducido). */
const HOLD_MS = FILLED_AT + 300;

/**
 * Loader del logo SGIA: los contornos se dibujan, se rellenan, se mantienen y se desvanecen en un ciclo de 3,7 s.
 * Un solo `requestAnimationFrame` con reloj propio: se detiene con la pestaña oculta, fuera de pantalla o en pausa,
 * y retoma sin sumar el tiempo detenido. `pathLength="1"` evita medir cada contorno con `getTotalLength()`.
 */
export function SgiaLogoLoader({ children }: { children?: ReactNode }) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [paused, setPaused] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const elapsed = useRef(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const strokes = Array.from(root.querySelectorAll<SVGPathElement>('path[data-delay]'));
    const layer = (name: string) => root.querySelector<SVGGElement>(`g[data-layer="${name}"]`)!;
    const [logo, outline, filled] = [layer('logo'), layer('outline'), layer('filled')];

    const paint = (ms: number) => {
      const f = logoFrame(ms);
      for (const p of strokes) p.style.strokeDashoffset = String(1 - f.drawn(Number(p.dataset.delay)));
      outline.style.opacity = String(f.outlineOpacity);
      filled.style.opacity = String(f.fillOpacity);
      logo.style.opacity = String(f.groupOpacity);
    };

    if (reduced) {
      paint(HOLD_MS);
      return;
    }

    let raf = 0;
    let last: number | null = null;
    let onScreen = true;
    const tick = (now: number) => {
      if (last !== null) elapsed.current += now - last;
      last = now;
      paint(elapsed.current);
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = !paused && onScreen && !document.hidden;
      if (run && !raf) {
        last = null;
        raf = requestAnimationFrame(tick);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            sync();
          });
    io?.observe(root);
    document.addEventListener('visibilitychange', sync);
    paint(elapsed.current);
    sync();

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [paused, reduced]);

  const replay = () => {
    elapsed.current = 0;
    setPaused(false);
  };

  return (
    <section
      ref={rootRef}
      className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-text"
    >
      <svg
        viewBox={LOGO_VIEWBOX}
        role="img"
        aria-label="Logo de SGIA: el bloque rojo de INACAP en 3D, con su barra blanca, junto a «SGIA» en letras 3D"
        className="h-auto max-h-[60vh] w-[clamp(280px,58vw,620px)] max-w-[84vw] max-[500px]:w-[84vw]"
      >
        <g data-layer="logo">
          <g data-layer="outline" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
            {MARK_FACES.map((face) => (
              <path key={face.id} d={face.d} data-delay={face.delay} pathLength={1} strokeDasharray={1} strokeWidth={0.095} />
            ))}
            {WORDMARK_GLYPHS.map((glyph, i) => (
              <path
                key={`back-${i}`}
                d={glyph.d}
                transform={`translate(${WORDMARK_DEPTH} ${-WORDMARK_DEPTH})`}
                data-delay={glyph.delay + WORDMARK_BACK_DELAY}
                pathLength={1}
                strokeDasharray={1}
                strokeWidth={0.095}
              />
            ))}
            {WORDMARK_GLYPHS.map((glyph, i) => (
              <path key={i} d={glyph.d} data-delay={glyph.delay} pathLength={1} strokeDasharray={1} strokeWidth={0.095} />
            ))}
          </g>
          <g data-layer="filled" style={{ opacity: 0 }}>
            {MARK_FACES.map((face) => (
              <path key={face.id} d={face.d} fill={face.fill} />
            ))}
            <path d={WORDMARK_EXTRUSION} fill="var(--ink-muted)" />
            {WORDMARK_GLYPHS.map((glyph, i) => (
              <path key={i} d={glyph.d} fill="currentColor" />
            ))}
          </g>
        </g>
      </svg>
      {children}
      <div className="absolute right-4 bottom-4 flex gap-1">
        <Button
          variant="ghost"
          size="icon"
          disabled={reduced}
          aria-label={paused ? 'Reproducir animación' : 'Pausar animación'}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? <Play aria-hidden="true" className="h-4 w-4" /> : <Pause aria-hidden="true" className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="icon" disabled={reduced} aria-label="Repetir animación" onClick={replay}>
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>
    </section>
  );
}
