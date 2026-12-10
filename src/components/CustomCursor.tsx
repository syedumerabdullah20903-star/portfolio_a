import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../hooks/useScrollAnimations';

interface CustomCursorProps {
  is3DNodeHovered?: boolean;
}

export function CustomCursor({ is3DNodeHovered = false }: CustomCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [isPointerHovered, setIsPointerHovered] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const updateAvailability = () => {
      const finePointer = window.matchMedia('(pointer: fine)').matches;
      const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
      const allow = finePointer && !coarsePointer && window.innerWidth >= 768 && !prefersReducedMotion();

      setEnabled(allow);
      if (allow) {
        document.body.classList.add('has-custom-cursor');
      } else {
        document.body.classList.remove('has-custom-cursor');
      }
    };

    updateAvailability();
    window.addEventListener('resize', updateAvailability);

    return () => {
      window.removeEventListener('resize', updateAvailability);
      document.body.classList.remove('has-custom-cursor');
    };
  }, []);

  useEffect(() => {
    const el = cursorRef.current;
    if (!enabled || !el) return;

    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0 });
    const xTo = gsap.quickTo(el, 'x', { duration: 0.16, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.16, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !window.matchMedia('(pointer: fine)').matches) return;
      gsap.to(el, { opacity: 1, duration: 0.2, overwrite: 'auto' });
      xTo(e.clientX);
      yTo(e.clientY);

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest('a, button, [role="button"], [data-cursor="pointer"]');
      setIsPointerHovered(Boolean(interactive));
    };

    const onLeave = () => {
      gsap.to(el, { opacity: 0, duration: 0.2 });
    };

    window.addEventListener('pointermove', onMove);
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled]);

  useEffect(() => {
    const el = cursorRef.current;
    if (!enabled || !el) return;

    const scaled = isPointerHovered || is3DNodeHovered;
    gsap.to(el, {
      scale: scaled ? 2.4 : 1,
      duration: 0.25,
      ease: 'power3.out',
    });
  }, [enabled, isPointerHovered, is3DNodeHovered]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[100] h-4 w-4 rounded-full border border-teal-400/80 bg-teal-400/15"
    />
  );
}
