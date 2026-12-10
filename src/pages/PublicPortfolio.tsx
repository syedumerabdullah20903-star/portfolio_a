import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { About } from '../components/About';
import { Certifications } from '../components/Certifications';
import { Contact } from '../components/Contact';
import { CustomCursor } from '../components/CustomCursor';
import {
  EducationSection,
  ProjectsSection,
  ResumeBanner,
  ServicesSection,
  TestimonialsSection,
} from '../components/DynamicSections';
import { Experience } from '../components/Experience';
import { Header } from '../components/Header';
import { Hero } from '../components/Hero';
import { Skills } from '../components/Skills';
import { WelcomeToast } from '../components/WelcomeToast';
import { DEFAULT_PORTFOLIO_PAYLOAD } from '../data/defaultPortfolioPayload';
import type { SectionId } from '../data/portfolio';
import { usePortfolioStorage } from '../hooks/useLocalStorage';
import { useScrollAnimations, type Scroll3DState } from '../hooks/useScrollAnimations';
import { api } from '../lib/api';
import type { PublicPortfolioPayload } from '../types/cms';
import { requestScrollTriggerRefresh } from '../utils/webgl';

const LazyHeroCanvas = lazy(() => import('../components/HeroCanvas'));
const LazyBarChart3D = lazy(() =>
  import('../components/BarChart3D').then((m) => ({ default: m.BarChart3D }))
);
const LazyRiskMatrix3D = lazy(() =>
  import('../components/RiskMatrix3D').then((m) => ({ default: m.RiskMatrix3D }))
);
const LazyWaveform3D = lazy(() =>
  import('../components/Waveform3D').then((m) => ({ default: m.Waveform3D }))
);
const LazyMacroGrid3D = lazy(() =>
  import('../components/MacroGrid3D').then((m) => ({ default: m.MacroGrid3D }))
);
const LazyMicroRing3D = lazy(() =>
  import('../components/MicroRing3D').then((m) => ({ default: m.MicroRing3D }))
);
const LazyNeuralNetwork3D = lazy(() =>
  import('../components/NeuralNetwork3D').then((m) => ({ default: m.NeuralNetwork3D }))
);

function SectionVizFallback() {
  return (
    <section className="flex min-h-[100dvh] items-center py-12 sm:py-20">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-[50dvh] min-h-[280px] w-full rounded-2xl border border-white/10 bg-[#05080F]/80 sm:h-[380px] lg:h-[480px]" />
      </div>
    </section>
  );
}

const SECTION_IDS: readonly SectionId[] = [
  'hero',
  'about',
  'experience',
  'certifications',
  'skills',
  'contact',
];

export function PublicPortfolio() {
  const appRef = useRef<HTMLDivElement>(null);
  const [is3DNodeHovered, setIs3DNodeHovered] = useState(false);
  const [portfolio, setPortfolio] = useState<PublicPortfolioPayload>(DEFAULT_PORTFOLIO_PAYLOAD);

  const scroll3DRef = useRef<Scroll3DState>({
    offsetX: 1.95,
    scale: 0.92,
    cameraZ: 5.3,
    rotationBoost: 0,
  });

  const {
    theme,
    toggleTheme,
    visited,
    markSectionVisited,
    showWelcomeBack,
    dismissWelcomeBack,
  } = usePortfolioStorage();

  // Fetch live published portfolio content from backend database
  useEffect(() => {
    let active = true;
    api
      .get<PublicPortfolioPayload>('/api/portfolio')
      .then((data) => {
        if (!active) return;
        setPortfolio(data);
        requestScrollTriggerRefresh();

        // Sync published SEO metadata dynamically
        const title = data.settings.seo_title || data.settings.website_title;
        if (title) document.title = title;

        const descText = data.settings.seo_description || data.settings.website_description;
        if (descText) {
          const metaDesc = document.querySelector('meta[name="description"]');
          if (metaDesc) metaDesc.setAttribute('content', descText);
          const ogDesc = document.querySelector('meta[property="og:description"]');
          if (ogDesc) ogDesc.setAttribute('content', descText);
        }
        const ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle && title) ogTitle.setAttribute('content', title);

        if (data.settings.favicon_url) {
          let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
          if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
          }
          link.href = data.settings.favicon_url;
        }
      })
      .catch(() => {
        // Keep baseline payload gracefully if offline
      });
    return () => {
      active = false;
    };
  }, []);

  useScrollAnimations(appRef, scroll3DRef);

  // Track section visibility with IntersectionObserver and persist to portfolio_visited
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-section') as SectionId | null;
            if (id && SECTION_IDS.includes(id)) {
              markSectionVisited(id);
            }
          }
        }
      },
      {
        threshold: 0.2,
        rootMargin: '0px 0px -10% 0px',
      }
    );

    const elements = document.querySelectorAll<HTMLElement>('[data-section]');
    elements.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [markSectionVisited, portfolio]);

  const { settings } = portfolio;
  const vis = settings.section_visibility;

  return (
    <div
      ref={appRef}
      className="relative min-h-[100dvh] touch-pan-y text-[#0F172A] transition-colors duration-300 dark:text-slate-100"
    >
      {/* Persistent Full-Viewport 3D Constellation Background */}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="fixed inset-0 z-0 h-[100dvh] w-full bg-[#F8FAFC] dark:bg-[#050505]"
          />
        }
      >
        <LazyHeroCanvas
          scroll3DRef={scroll3DRef}
          theme={theme}
          onNodeHoverChange={setIs3DNodeHovered}
        />
      </Suspense>

      {/* Readability gradient overlay ensuring crisp contrast without veiling 3D graphics on mobile */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 bg-gradient-to-b from-[#F8FAFC]/35 via-[#F8FAFC]/15 to-[#F8FAFC]/40 dark:from-[#050505]/30 dark:via-[#050505]/10 dark:to-[#050505]/35 md:bg-gradient-to-r md:from-[#F8FAFC]/90 md:via-[#F8FAFC]/55 md:to-transparent dark:md:from-[#050505]/88 dark:md:via-[#050505]/50 dark:md:to-transparent"
      />

      {/* Custom GSAP Circular Cursor (Desktop fine-pointer only) */}
      <CustomCursor is3DNodeHovered={is3DNodeHovered} />

      {/* Fixed Glassmorphism Header */}
      <Header theme={theme} onToggleTheme={toggleTheme} visited={visited} settings={settings} />

      {/* Main Scroll Flow */}
      <main className="pointer-events-none relative z-20 touch-pan-y">
        {vis.hero && <Hero hero={portfolio.hero} resume={vis.resume ? portfolio.resume : undefined} />}
        {vis.about && <About about={portfolio.about} education={portfolio.education} />}

        {/* Existing 6 Financial, Risk, Economics & AI 3D Data Visualization Sections */}
        {vis.visualizations && (
          <>
            <Suspense fallback={<SectionVizFallback />}>
              <LazyBarChart3D />
            </Suspense>
            <Suspense fallback={<SectionVizFallback />}>
              <LazyRiskMatrix3D />
            </Suspense>
            <Suspense fallback={<SectionVizFallback />}>
              <LazyWaveform3D />
            </Suspense>
            <Suspense fallback={<SectionVizFallback />}>
              <LazyMacroGrid3D />
            </Suspense>
            <Suspense fallback={<SectionVizFallback />}>
              <LazyMicroRing3D />
            </Suspense>
            <Suspense fallback={<SectionVizFallback />}>
              <LazyNeuralNetwork3D />
            </Suspense>
          </>
        )}

        {vis.projects && (
          <ProjectsSection
            projects={portfolio.projects}
            defaultCoverUrl={settings.default_project_image_url}
          />
        )}

        {vis.experience && <Experience items={portfolio.experience} />}
        {vis.education && portfolio.education.length > 1 && (
          <EducationSection education={portfolio.education} />
        )}
        {vis.certifications && <Certifications items={portfolio.certifications} />}
        {vis.skills && <Skills items={portfolio.skills} />}
        {vis.services && <ServicesSection services={portfolio.services} />}
        {vis.testimonials && <TestimonialsSection testimonials={portfolio.testimonials} />}
        {vis.resume && <ResumeBanner resume={portfolio.resume} />}
        {vis.contact && <Contact contact={portfolio.contact} />}
      </main>

      {/* Minimalist Footer */}
      <footer className="relative z-20 border-t border-slate-200/80 bg-white/40 py-8 backdrop-blur-md dark:border-white/10 dark:bg-[#050505]/50">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-sm text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <span className="font-display font-semibold text-slate-900 dark:text-white">
              {settings.profile_name}
            </span>
            {settings.footer_text && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {settings.footer_text}
              </span>
            )}
          </div>
          <span className="font-mono text-xs tabular-nums">
            {settings.copyright_text || `© ${new Date().getFullYear()} ${settings.profile_name}`}
          </span>
        </div>
      </footer>

      <WelcomeToast visible={showWelcomeBack} onDismiss={dismissWelcomeBack} />
    </div>
  );
}
