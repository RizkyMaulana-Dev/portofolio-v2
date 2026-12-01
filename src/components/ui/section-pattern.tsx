'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

type SectionPatternEdge = 'left' | 'right' | 'full';
type SectionPatternVariant = 'grid' | 'dots' | 'hatch';

const PATTERNS: Record<SectionPatternVariant, CSSProperties> = {
  grid: {
    backgroundImage:
      'linear-gradient(to right, var(--color-pattern-grid-strong) 1px, transparent 1px), linear-gradient(to bottom, var(--color-pattern-grid-strong) 1px, transparent 1px)',
    backgroundSize: '34px 34px',
  },
  dots: {
    backgroundImage: 'radial-gradient(circle, var(--color-pattern-dot) 1px, transparent 1.2px)',
    backgroundSize: '19px 19px',
  },
  hatch: {
    backgroundImage:
      'repeating-linear-gradient(135deg, var(--color-pattern-hatch) 0 1px, transparent 1px 10px)',
  },
};

// Which token each variant paints with, so the glow layer can override just that.
const PATTERN_TOKEN: Record<SectionPatternVariant, string> = {
  grid: '--color-pattern-grid-strong',
  dots: '--color-pattern-dot',
  hatch: '--color-pattern-hatch',
};

const GLOW_COLOR = 'color-mix(in srgb, var(--color-foreground) 45%, transparent)';
const GLOW_MASK =
  'radial-gradient(circle 170px at var(--mx, -400px) var(--my, -400px), #000 0%, rgb(0 0 0 / 0.6) 42%, transparent 72%)';
const GLOW_WASH =
  'radial-gradient(circle 230px at var(--mx, -400px) var(--my, -400px), color-mix(in srgb, var(--color-foreground) 7%, transparent), transparent 70%)';

const HORIZONTAL_FADE: Record<'left' | 'right', string> = {
  left: 'linear-gradient(to right, #000 0%, rgb(0 0 0 / 0.68) 36%, transparent 100%)',
  right: 'linear-gradient(to left, #000 0%, rgb(0 0 0 / 0.68) 36%, transparent 100%)',
};

const VERTICAL_FADE =
  'linear-gradient(to bottom, transparent 0%, #000 10%, #000 90%, transparent 100%)';

/**
 * Quiet perimeter texture for section margins. With `edge="full"` it covers the
 * whole section. `interactive` adds a cursor-following spotlight that lights the
 * pattern only near the pointer (pointer-fine + hover devices, motion allowed).
 */
export function SectionPattern({
  edge = 'left',
  variant = 'grid',
  interactive = false,
  className,
}: {
  edge?: SectionPatternEdge;
  variant?: SectionPatternVariant;
  interactive?: boolean;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const isFull = edge === 'full';
  const isLeft = edge === 'left';

  useEffect(() => {
    if (!interactive) return;
    const root = rootRef.current;
    const glow = glowRef.current;
    const host = root?.parentElement;
    if (!root || !glow || !host) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      glow.style.setProperty('--mx', `${x}px`);
      glow.style.setProperty('--my', `${y}px`);
    };

    const onMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      x = event.clientX - rect.left;
      y = event.clientY - rect.top;
      glow.style.opacity = '1';
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const onLeave = () => {
      glow.style.opacity = '0';
    };

    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, [interactive]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute z-0 overflow-hidden select-none',
        isFull ? 'inset-0' : 'inset-y-0 w-[clamp(7.5rem,24vw,22rem)]',
        !isFull && (isLeft ? 'left-0' : 'right-0'),
        className
      )}
      style={isFull ? undefined : { maskImage: VERTICAL_FADE, WebkitMaskImage: VERTICAL_FADE }}
    >
      <div
        className={cn('absolute inset-0', isFull ? 'opacity-60' : 'opacity-70')}
        style={{
          ...PATTERNS[variant],
          ...(isFull
            ? {}
            : {
                maskImage: HORIZONTAL_FADE[isLeft ? 'left' : 'right'],
                WebkitMaskImage: HORIZONTAL_FADE[isLeft ? 'left' : 'right'],
              }),
        }}
      />

      {interactive && (
        <div
          ref={glowRef}
          className="absolute inset-0 opacity-0 transition-opacity duration-500 ease-out"
        >
          <div
            className="absolute inset-0"
            style={
              {
                ...PATTERNS[variant],
                [PATTERN_TOKEN[variant]]: GLOW_COLOR,
                maskImage: GLOW_MASK,
                WebkitMaskImage: GLOW_MASK,
              } as CSSProperties
            }
          />
          <div className="absolute inset-0" style={{ backgroundImage: GLOW_WASH }} />
        </div>
      )}

      {!isFull && (
        <>
          <span
            aria-hidden="true"
            className={cn(
              'bg-foreground/[0.055] absolute inset-y-10 w-px md:inset-y-12',
              isLeft ? 'left-4 md:left-7' : 'right-4 md:right-7'
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'bg-foreground/[0.08] absolute top-10 h-px w-3 md:top-12',
              isLeft ? 'left-4 md:left-7' : 'right-4 md:right-7'
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'bg-foreground/[0.08] absolute bottom-10 h-px w-3 md:bottom-12',
              isLeft ? 'left-4 md:left-7' : 'right-4 md:right-7'
            )}
          />
        </>
      )}
    </div>
  );
}