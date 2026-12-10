import { ArrowRight, ChevronDown, FileDown, Mail } from 'lucide-react';
import { useRef } from 'react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { useMagneticButton } from '../hooks/useScrollAnimations';
import type { HeroSectionData, ResumeSettingsData } from '../types/cms';

export function Hero({
  hero,
  resume,
}: {
  hero: HeroSectionData;
  resume?: ResumeSettingsData;
}) {
  const expBtnRef = useRef<HTMLAnchorElement>(null);
  const expTextRef = useRef<HTMLSpanElement>(null);
  const contactBtnRef = useRef<HTMLAnchorElement>(null);
  const contactTextRef = useRef<HTMLSpanElement>(null);

  useMagneticButton(expBtnRef, expTextRef, 0.3, 0.5);
  useMagneticButton(contactBtnRef, contactTextRef, 0.3, 0.5);

  if (!hero.is_visible) return null;

  return (
    <section
      id="hero"
      data-section="hero"
      aria-labelledby="hero-heading"
      className="relative flex min-h-[100dvh] flex-col justify-center bg-transparent pt-24 pb-12"
    >
      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: High-contrast Typography & Magnetic CTAs */}
        <div
          data-hero-float
          className="pointer-events-auto relative z-20 rounded-2xl border border-slate-200/50 bg-white/65 p-5 backdrop-blur-sm dark:border-white/10 dark:bg-[#050505]/45 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:py-10 md:backdrop-blur-none md:dark:bg-transparent lg:col-span-6"
        >
          {hero.show_profile_image && hero.profile_image_url && (
            <div data-hero-stagger className="mb-4">
              <img
                src={hero.profile_image_url}
                alt={hero.heading}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-2xl border border-teal-400/40 object-cover shadow-lg"
              />
            </div>
          )}

          {hero.kicker && (
            <p
              data-hero-stagger
              className="font-mono text-xs tracking-wide text-teal-700 dark:text-teal-400 sm:text-sm"
            >
              {hero.kicker}
            </p>
          )}

          <h1
            id="hero-heading"
            data-hero-stagger
            className="mt-4 font-display text-4xl font-bold tracking-tighter text-slate-950 [text-wrap:balance] dark:text-white sm:text-6xl md:text-7xl lg:leading-[1.02]"
          >
            {hero.heading}
          </h1>

          {hero.show_subtitle && hero.subtitle && (
            <p
              data-hero-stagger
              className="mt-4 max-w-xl font-display text-lg font-semibold text-slate-800 dark:text-slate-100 sm:text-xl"
            >
              {hero.subtitle}
            </p>
          )}

          <p
            data-hero-stagger
            className="mt-3 font-mono text-xs tracking-widest text-teal-700/80 uppercase dark:text-teal-400/70 md:hidden"
          >
            Interactive 3D Core — Tap nodes to inspect
          </p>
          <p
            data-hero-stagger
            className="mt-3 hidden font-mono text-xs tracking-widest text-teal-700/80 uppercase dark:text-teal-400/70 md:block"
          >
            Interactive 3D Core — Hover nodes to inspect
          </p>

          {hero.show_introduction && hero.introduction && (
            <p
              data-hero-stagger
              className="mt-5 max-w-xl text-base leading-relaxed text-slate-700 dark:text-slate-300 md:text-lg"
            >
              {hero.introduction}
            </p>
          )}

          <div data-hero-stagger className="mt-8 flex flex-wrap items-center gap-4">
            {hero.show_primary_cta && (
              <a
                ref={expBtnRef}
                href={hero.primary_cta_href}
                className="inline-flex min-h-[48px] items-center rounded-full bg-teal-500 px-7 py-3 text-sm font-semibold text-black transition-colors duration-300 hover:bg-teal-400 hover:shadow-[0_0_28px_rgba(0,255,163,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 whitespace-nowrap shrink-0"
              >
                <span ref={expTextRef} className="inline-flex items-center gap-2 pointer-events-none">
                  <span>{hero.primary_cta_text}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </a>
            )}

            {hero.show_secondary_cta && (
              <a
                ref={contactBtnRef}
                href={hero.secondary_cta_href}
                className="inline-flex min-h-[48px] items-center rounded-full border border-slate-300 bg-white/70 px-7 py-3 text-sm font-semibold text-slate-900 backdrop-blur-md transition-colors duration-300 hover:bg-white/95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:border-white/20 dark:bg-white/[0.04] dark:text-white dark:hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <span
                  ref={contactTextRef}
                  className="inline-flex items-center gap-2 pointer-events-none"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{hero.secondary_cta_text}</span>
                </span>
              </a>
            )}

            {resume?.is_visible && resume.file_url && (
              <a
                href={resume.file_url}
                target="_blank"
                rel="noopener noreferrer"
                download={resume.file_name || 'resume.pdf'}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-teal-500/40 bg-teal-500/10 px-6 py-3 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-500/20 dark:text-[#00FFA3] whitespace-nowrap shrink-0"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span>{resume.button_text || 'Resume'}</span>
              </a>
            )}
          </div>

          {hero.show_social_links && (hero.linkedin_url || hero.github_url) && (
            <div data-hero-stagger className="mt-6 flex items-center gap-3 md:hidden">
              {hero.linkedin_url && (
                <a
                  href={hero.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full border border-slate-300 bg-white/70 text-slate-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200"
                >
                  <FaLinkedin className="h-4 w-4" />
                </a>
              )}
              {hero.github_url && (
                <a
                  href={hero.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full border border-slate-300 bg-white/70 text-slate-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-200"
                >
                  <FaGithub className="h-4 w-4" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bouncing Scroll-to-Explore Indicator */}
      {hero.show_scroll_indicator && (
        <div className="pointer-events-auto relative z-20 mt-6 flex justify-center">
          <a
            href="#about"
            aria-label="Scroll to explore About section"
            className="inline-flex min-h-[44px] flex-col items-center justify-center gap-1 px-4 py-2 font-mono text-xs text-slate-600 transition-colors duration-300 hover:text-teal-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400 dark:text-[#8892B0] dark:hover:text-[#00FFA3]"
          >
            <span>Scroll to explore</span>
            <ChevronDown data-scroll-bounce className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      )}
    </section>
  );
}
