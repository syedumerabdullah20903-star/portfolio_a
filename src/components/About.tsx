import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../hooks/useScrollAnimations';
import type { AboutSectionData, EducationItem } from '../types/cms';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const FALLBACK_PORTRAIT =
  '/assets/aistudio/WhatsApp_Image_2026-12-01_at_5.28.35_PM_c3269dc9.jpeg';

export function About({
  about,
  education,
}: {
  about: AboutSectionData;
  education: EducationItem[];
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const revealWrapperRef = useRef<HTMLDivElement>(null);
  const floatWrapperRef = useRef<HTMLDivElement>(null);
  const tiltCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) return;

    const mm = gsap.matchMedia(sectionRef);
    let cleanupListeners: (() => void) | undefined;

    // Desktop (>= 768px): Full scroll scale, infinite float, and mouse 3D tilt
    mm.add('(min-width: 768px)', () => {
      if (revealWrapperRef.current) {
        gsap.fromTo(
          revealWrapperRef.current,
          { scale: 0.85, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.9,
            ease: 'power4.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 80%',
              once: true,
            },
          }
        );
      }

      if (floatWrapperRef.current) {
        gsap.to(floatWrapperRef.current, {
          y: '-=14',
          duration: 3,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      const tiltEl = tiltCardRef.current;
      if (tiltEl && window.matchMedia('(pointer: fine)').matches) {
        gsap.set(tiltEl, { transformPerspective: 900, transformStyle: 'preserve-3d' });
        const rotateXTo = gsap.quickTo(tiltEl, 'rotateX', {
          duration: 0.45,
          ease: 'power3.out',
        });
        const rotateYTo = gsap.quickTo(tiltEl, 'rotateY', {
          duration: 0.45,
          ease: 'power3.out',
        });

        const handlePointerMove = (e: PointerEvent) => {
          if (e.pointerType !== 'mouse' || !window.matchMedia('(pointer: fine)').matches) return;
          const rect = tiltEl.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return;
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          rotateYTo(nx * 16);
          rotateXTo(-ny * 16);
        };

        const handlePointerLeave = () => {
          rotateXTo(0);
          rotateYTo(0);
        };

        tiltEl.addEventListener('pointermove', handlePointerMove);
        tiltEl.addEventListener('pointerleave', handlePointerLeave);

        cleanupListeners = () => {
          tiltEl.removeEventListener('pointermove', handlePointerMove);
          tiltEl.removeEventListener('pointerleave', handlePointerLeave);
        };
      }
    });

    // Mobile (< 768px): Lightweight opacity-only fade-in, no floating loop or mouse listeners
    mm.add('(max-width: 767px)', () => {
      if (revealWrapperRef.current) {
        gsap.fromTo(
          revealWrapperRef.current,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.45,
            ease: 'power2.out',
            clearProps: 'opacity',
            scrollTrigger: {
              trigger: revealWrapperRef.current,
              start: 'top 92%',
              once: true,
            },
          }
        );
      }
    });

    return () => {
      cleanupListeners?.();
      mm.revert();
    };
  }, []);

  if (!about.is_visible) return null;

  const portraitSrc = about.profile_image_url || FALLBACK_PORTRAIT;
  const primaryEducation = education[0];

  return (
    <section
      ref={sectionRef}
      id="about"
      data-section="about"
      aria-labelledby="about-heading"
      className="flex min-h-[100dvh] items-center bg-transparent py-20 sm:py-28"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto grid max-w-4xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Holographic Floating Portrait */}
          <div
            ref={revealWrapperRef}
            className="mx-auto w-full max-w-[260px] sm:max-w-[290px] lg:col-span-5 lg:max-w-none"
          >
            <div ref={floatWrapperRef}>
              <div
                ref={tiltCardRef}
                data-cursor="pointer"
                className="relative overflow-hidden rounded-2xl border border-teal-500/30 bg-white/5 p-1 backdrop-blur-md shadow-[0_0_40px_rgba(20,184,166,0.2)]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#050505]">
                  <img
                    src={portraitSrc}
                    alt={`${about.heading} portrait`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top grayscale-[20%] contrast-[110%] brightness-[90%] [mask-image:radial-gradient(circle_at_50%_42%,black_44%,transparent_94%)] [-webkit-mask-image:radial-gradient(circle_at_50%_42%,black_44%,transparent_94%)]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-teal-500/10"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,transparent_46%,rgba(5,5,5,0.88)_95%)]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Editorial Summary + Education & Personal Info */}
          <div className="lg:col-span-7">
            <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
              {about.kicker || 'Profile'}
            </p>
            <h2
              id="about-heading"
              data-reveal-title
              className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-5xl"
            >
              {about.heading}
            </h2>

            <div data-reveal-lines className="mt-5 space-y-5">
              <p
                data-reveal-line
                className="text-base leading-relaxed text-slate-700 dark:text-slate-300 md:text-lg"
              >
                {about.description}
              </p>

              {about.highlights.length > 0 && (
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {about.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 dark:bg-[#00FFA3]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div data-reveal-cards className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {primaryEducation && (
                <div
                  data-reveal-card
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] dark:border-white/10 dark:bg-white/[0.04]"
                >
                  <p className="font-mono text-xs text-teal-700 dark:text-teal-400">Education</p>
                  <h3 className="mt-2 font-display text-lg font-bold text-slate-950 dark:text-white">
                    {primaryEducation.degree}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {primaryEducation.institution} ·{' '}
                    <span className="font-mono tabular-nums">{primaryEducation.dates}</span>
                  </p>
                </div>
              )}

              {about.personal_info.map((info, idx) => (
                <div
                  key={`${info.label}-${idx}`}
                  data-reveal-card
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] dark:border-white/10 dark:bg-white/[0.04]"
                >
                  <p className="font-mono text-xs text-teal-700 dark:text-teal-400">
                    {info.label}
                  </p>
                  <p className="mt-2 font-display text-base font-bold text-slate-950 dark:text-white">
                    {info.value}
                  </p>
                </div>
              ))}

              {about.stats.map((stat, idx) => (
                <div
                  key={`${stat.label}-${idx}`}
                  data-reveal-card
                  className="rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04]"
                >
                  <p className="font-mono text-xs text-teal-700 dark:text-teal-400">{stat.label}</p>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-[#00FFA3]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
