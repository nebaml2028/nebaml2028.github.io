import { useEffect, useRef, useState } from 'react';

export interface ChoreographyPhases {
  /** Raw smoothed scroll progress 0..1 */
  progress: number;
  /** 1 at scroll=0, fades out cleanly by ~10% scroll */
  promptOpacity: number;
  /** Ambient pastel sunlight tint — 0 at load so screen starts pure off-white */
  ambientBloomOpacity: number;
  /** 0..1 drive for disco ball strings & upward parallax ascent */
  discoAscent: number;
  /** 0..1 drive for wildflower drift alongside rising disco balls */
  wildflowerProgress: number;
  /** 0..1 opacity & scale-in for main centerpiece (Haley Mansion diorama) */
  mansionReveal: number;
  /** 0..1 fade-in for the top "Nora & Adam" navbar once centerpiece settles */
  navbarReveal: number;
  prefersReducedMotion: boolean;
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function computePhases(progress: number, prefersReducedMotion: boolean): ChoreographyPhases {
  const p = clamp01(progress);

  return {
    progress: p,
    promptOpacity: 1 - smoothstep(0.0, 0.09, p),
    ambientBloomOpacity: smoothstep(0.04, 0.55, p),
    discoAscent: clamp01(p / 0.56),
    wildflowerProgress: clamp01((p - 0.07) / 0.56),
    mansionReveal: smoothstep(0.4, 0.78, p),
    navbarReveal: smoothstep(0.76, 0.9, p),
    prefersReducedMotion,
  };
}

/**
 * Tracks smoothed normalized scroll progress (0..1) inside a sticky scroll track.
 */
export function useScrollProgress(trackRef: React.RefObject<HTMLDivElement | null>): ChoreographyPhases {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [progress, setProgress] = useState<number>(() => (prefersReducedMotion ? 1 : 0));
  const targetRef = useRef<number>(prefersReducedMotion ? 1 : 0);
  const currentRef = useRef<number>(prefersReducedMotion ? 1 : 0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => {
      setPrefersReducedMotion(mq.matches);
      if (mq.matches) {
        targetRef.current = 1;
        currentRef.current = 1;
        setProgress(1);
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const updateTarget = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      const raw = clamp01(-rect.top / maxScroll);
      targetRef.current = raw;
    };

    updateTarget();
    window.addEventListener('scroll', updateTarget, { passive: true });
    window.addEventListener('resize', updateTarget, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const diff = targetRef.current - currentRef.current;
      if (Math.abs(diff) > 0.0004) {
        const factor = 1 - Math.exp(-dt * 15);
        currentRef.current += diff * factor;
        setProgress(currentRef.current);
      } else if (currentRef.current !== targetRef.current) {
        currentRef.current = targetRef.current;
        setProgress(currentRef.current);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('scroll', updateTarget);
      window.removeEventListener('resize', updateTarget);
      window.cancelAnimationFrame(rafId);
    };
  }, [trackRef]);

  return computePhases(progress, prefersReducedMotion);
}
