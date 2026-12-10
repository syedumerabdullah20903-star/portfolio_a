import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, type RefObject } from 'react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export interface Scroll3DState {
  offsetX: number;
  scale: number;
  cameraZ: number;
  rotationBoost: number;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isDesktopPointerDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return (
    window.innerWidth >= 768 &&
    window.matchMedia('(pointer: fine)').matches &&
    !window.matchMedia('(pointer: coarse)').matches
  );
}

/**
 * Orchestrates responsive GSAP & ScrollTrigger animations using gsap.matchMedia():
 * - Desktop (>= 768px): Full Hero timeline, continuous float, ScrollTrigger 3D constellation
 *   positioning, staggered line reveals, and 3D perspective card pop-ins.
 * - Mobile (< 768px): Same 3D constellation scroll animation (centered for portrait/narrow
 *   screens) + lightweight reveal animations without mouse-only parallax.
 */
export function useScrollAnimations(
  containerRef: RefObject<HTMLElement | null>,
  scroll3DRef: React.MutableRefObject<Scroll3DState>
) {
  useEffect(() => {
    if (typeof window === 'undefined' || !containerRef.current) return;
    if (prefersReducedMotion()) return;

    const mm = gsap.matchMedia(containerRef);

    // DESKTOP & LANDSCAPE TABLET (>= 768px)
    mm.add('(min-width: 768px)', () => {
      scroll3DRef.current.offsetX = 1.95;
      scroll3DRef.current.scale = 0.92;
      scroll3DRef.current.cameraZ = 5.3;
      scroll3DRef.current.rotationBoost = 0;

      gsap.from('[data-hero-stagger]', {
        y: 44,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power4.out',
        clearProps: 'transform,opacity',
      });

      gsap.to('[data-hero-float]', {
        y: '-=8',
        duration: 3.0,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.0,
      });

      gsap.to('[data-scroll-bounce]', {
        y: 7,
        duration: 1.05,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut',
      });

      gsap.to(scroll3DRef.current, {
        offsetX: 2.45,
        scale: 0.78,
        cameraZ: 6.8,
        rotationBoost: Math.PI * 0.45,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          endTrigger: '#experience',
          end: 'center center',
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });

      const titles = gsap.utils.toArray<HTMLElement>('[data-reveal-title]');
      titles.forEach((title) => {
        gsap.fromTo(
          title,
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: 'power4.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: title,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });

      const lineGroups = gsap.utils.toArray<HTMLElement>('[data-reveal-lines]');
      lineGroups.forEach((group) => {
        const lines = group.querySelectorAll<HTMLElement>('[data-reveal-line]');
        const targets = lines.length > 0 ? lines : [group];
        gsap.fromTo(
          targets,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: group,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });

      const cardGroups = gsap.utils.toArray<HTMLElement>('[data-reveal-cards]');
      cardGroups.forEach((group) => {
        const cards = group.querySelectorAll<HTMLElement>('[data-reveal-card]');
        const targets = cards.length > 0 ? cards : [group];
        gsap.fromTo(
          targets,
          {
            y: 64,
            opacity: 0,
            rotateX: 14,
            transformPerspective: 1000,
            transformOrigin: 'top center',
          },
          {
            y: 0,
            opacity: 1,
            rotateX: 0,
            duration: 0.85,
            stagger: 0.12,
            ease: 'power4.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: group,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });
    });

    // MOBILE (< 768px): Preserve identical 3D scroll choreography centered for narrow screens
    mm.add('(max-width: 767px)', () => {
      scroll3DRef.current.offsetX = 0;
      scroll3DRef.current.scale = 0.82;
      scroll3DRef.current.cameraZ = 5.9;
      scroll3DRef.current.rotationBoost = 0;

      gsap.from('[data-hero-stagger]', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.to('[data-scroll-bounce]', {
        y: 7,
        duration: 1.05,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut',
      });

      // Same ScrollTrigger constellation rotation & depth transition on mobile scroll
      gsap.to(scroll3DRef.current, {
        offsetX: 0,
        scale: 0.68,
        cameraZ: 7.2,
        rotationBoost: Math.PI * 0.45,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          endTrigger: '#experience',
          end: 'center center',
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });

      const mobileTargets = gsap.utils.toArray<HTMLElement>(
        '[data-reveal-title], [data-reveal-line], [data-reveal-card]'
      );
      mobileTargets.forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.45,
            ease: 'power2.out',
            clearProps: 'opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              once: true,
            },
          }
        );
      });
    });

    // Only refresh ScrollTrigger on genuine width changes, orientation changes, or tab return
    let resizeTimer: number | undefined;
    let lastWidth = window.innerWidth;

    const scheduleRefresh = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 180);
    };

    const handleResize = () => {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        scheduleRefresh();
      }
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        scheduleRefresh();
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', scheduleRefresh);
    document.addEventListener('visibilitychange', handleVisibility);

    let cancelled = false;
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) {
          scheduleRefresh();
        }
      });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', scheduleRefresh);
      document.removeEventListener('visibilitychange', handleVisibility);
      mm.revert();
    };
  }, [containerRef, scroll3DRef]);
}

/**
 * Attaches a GSAP magnetic pull effect strictly on desktop fine-pointer devices.
 */
export function useMagneticButton(
  buttonRef: RefObject<HTMLElement | null>,
  innerRef?: RefObject<HTMLElement | null>,
  outerStrength = 0.3,
  innerStrength = 0.5
) {
  useEffect(() => {
    const el = buttonRef.current;
    if (!el || typeof window === 'undefined' || prefersReducedMotion()) return;
    if (!window.matchMedia('(pointer: fine)').matches || window.innerWidth < 768) {
      return;
    }

    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'expo.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'expo.out' });

    const innerEl = innerRef?.current ?? null;
    const innerXTo = innerEl
      ? gsap.quickTo(innerEl, 'x', { duration: 0.35, ease: 'expo.out' })
      : null;
    const innerYTo = innerEl
      ? gsap.quickTo(innerEl, 'y', { duration: 0.35, ease: 'expo.out' })
      : null;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !window.matchMedia('(pointer: fine)').matches) return;
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      xTo(relX * outerStrength);
      yTo(relY * outerStrength);
      if (innerXTo && innerYTo) {
        innerXTo(relX * (innerStrength - outerStrength));
        innerYTo(relY * (innerStrength - outerStrength));
      }
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
      if (innerXTo && innerYTo) {
        innerXTo(0);
        innerYTo(0);
      }
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [buttonRef, innerRef, outerStrength, innerStrength]);
}
