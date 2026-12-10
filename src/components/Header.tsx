import gsap from 'gsap';
import { Check, Lock, Menu, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import type { SectionId } from '../data/portfolio';
import type { PortfolioTheme, VisitedSections } from '../hooks/useLocalStorage';
import { prefersReducedMotion } from '../hooks/useScrollAnimations';
import type { GlobalSettingsData } from '../types/cms';
import { MagneticButton } from './MagneticButton';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  theme: PortfolioTheme;
  onToggleTheme: () => void;
  visited: VisitedSections;
  settings: GlobalSettingsData;
}

export function Header({ theme, onToggleTheme, visited, settings }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const visibleNav = settings.navigation_links
    .filter((n) => n.is_visible)
    .sort((a, b) => a.sort_order - b.sort_order);

  const openMenu = useCallback(() => {
    setMenuMounted(true);
    setMobileMenuOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    if (!overlayRef.current || prefersReducedMotion()) {
      setMobileMenuOpen(false);
      setMenuMounted(false);
      return;
    }

    gsap.to(overlayRef.current, {
      xPercent: 100,
      opacity: 0,
      duration: 0.32,
      ease: 'power3.in',
      onComplete: () => {
        setMobileMenuOpen(false);
        setMenuMounted(false);
      },
    });
  }, []);

  useEffect(() => {
    if (!menuMounted || !overlayRef.current) return;

    if (prefersReducedMotion()) {
      gsap.set(overlayRef.current, { xPercent: 0, opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        overlayRef.current,
        { xPercent: 100, opacity: 0 },
        { xPercent: 0, opacity: 1, duration: 0.38, ease: 'power4.out' }
      );

      const links = itemRefs.current.filter(Boolean);
      if (links.length > 0) {
        gsap.fromTo(
          links,
          { x: 24, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.35, stagger: 0.05, delay: 0.1, ease: 'power3.out' }
        );
      }
    }, overlayRef);

    return () => ctx.revert();
  }, [menuMounted]);

  useEffect(() => {
    if (!menuMounted || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuMounted, closeMenu]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-slate-200/80 bg-[#F8FAFC]/80 backdrop-blur-xl transition-colors duration-300 dark:border-white/10 dark:bg-[#050505]/75">
        {settings.announcement_banner.enabled && settings.announcement_banner.text && (
          <div className="border-b border-teal-500/20 bg-teal-500/10 px-4 py-1.5 text-center text-xs font-medium text-teal-900 dark:text-[#00FFA3]">
            <span>{settings.announcement_banner.text}</span>
            {settings.announcement_banner.link_url && (
              <a
                href={settings.announcement_banner.link_url}
                className="ml-2 underline underline-offset-2 hover:opacity-80"
              >
                {settings.announcement_banner.link_text || 'Learn more'}
              </a>
            )}
          </div>
        )}

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
          {/* Left: Brand Wordmark */}
          <a
            href="#hero"
            className="inline-flex min-h-[44px] items-center gap-2.5 font-display text-base font-bold tracking-tight text-slate-950 transition-colors duration-300 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:text-white dark:hover:text-[#00FFA3] sm:text-lg whitespace-nowrap shrink-0"
          >
            {settings.logo_url && (
              <img
                src={settings.logo_url}
                alt=""
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded object-cover"
              />
            )}
            <span>{settings.profile_name}</span>
          </a>

          {/* Center: Desktop Nav Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {visibleNav.map((item) => {
              const sectionKey = item.href.replace('#', '') as SectionId;
              const isVisited = Boolean(visited[sectionKey]);
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors duration-300 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400 dark:text-[#8892B0] dark:hover:text-white whitespace-nowrap shrink-0"
                >
                  <span className="border-b border-transparent pb-0.5 transition-colors duration-300 group-hover:border-teal-600 dark:group-hover:border-[#00FFA3]">
                    {item.label}
                  </span>
                  {isVisited && (
                    <Check
                      className="h-3 w-3 text-teal-600 dark:text-[#00FFA3]"
                      aria-label={`${item.label} visited`}
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Right: Social Icons (Desktop), Admin Entry, Theme Toggle & Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1.5">
              {settings.social_urls.linkedin && (
                <MagneticButton strength={0.35}>
                  <a
                    href={settings.social_urls.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${settings.profile_name} LinkedIn Profile`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full p-2.5 text-slate-500 transition-colors duration-300 hover:text-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:text-slate-400 dark:hover:text-[#00FFA3]"
                  >
                    <FaLinkedin className="h-5 w-5" aria-hidden="true" />
                  </a>
                </MagneticButton>
              )}

              {settings.social_urls.github && (
                <MagneticButton strength={0.35}>
                  <a
                    href={settings.social_urls.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${settings.profile_name} GitHub Profile`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full p-2.5 text-slate-500 transition-colors duration-300 hover:text-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:text-slate-400 dark:hover:text-[#00FFA3]"
                  >
                    <FaGithub className="h-5 w-5" aria-hidden="true" />
                  </a>
                </MagneticButton>
              )}
            </div>

            <Link
              to="/admin"
              aria-label="Portfolio Admin Panel"
              title="Admin Panel"
              className="hidden sm:inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-slate-300/80 bg-white/70 p-2 text-slate-600 transition-colors hover:border-teal-500 hover:text-teal-700 dark:border-white/15 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-teal-400 dark:hover:text-[#00FFA3]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
            </Link>

            <ThemeToggle theme={theme} onToggle={onToggleTheme} />

            <button
              type="button"
              onClick={mobileMenuOpen ? closeMenu : openMenu}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-fullscreen-navigation"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-slate-300 bg-white/80 p-3 text-slate-800 transition-colors duration-300 hover:border-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:border-white/15 dark:bg-white/[0.04] dark:text-white dark:hover:border-teal-400 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen GSAP Glassmorphism Mobile Menu Overlay */}
      {menuMounted && (
        <div
          ref={overlayRef}
          id="mobile-fullscreen-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="fixed inset-0 z-40 flex h-[100dvh] w-full flex-col justify-between bg-[#F8FAFC]/95 px-6 pt-24 pb-10 backdrop-blur-2xl dark:bg-[#050505]/95 md:hidden"
        >
          <nav aria-label="Mobile navigation">
            <ul className="flex flex-col gap-2">
              {visibleNav.map((item, idx) => {
                const sectionKey = item.href.replace('#', '') as SectionId;
                const isVisited = Boolean(visited[sectionKey]);
                return (
                  <li key={item.id}>
                    <a
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      href={item.href}
                      onClick={closeMenu}
                      className="flex min-h-[52px] items-center justify-between rounded-2xl border border-slate-200/70 bg-white/60 px-5 py-3 font-display text-xl font-bold text-slate-900 transition-colors duration-200 hover:border-teal-500/50 hover:text-teal-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:hover:border-teal-400/50 dark:hover:text-[#00FFA3]"
                    >
                      <span>{item.label}</span>
                      {isVisited && (
                        <Check
                          className="h-5 w-5 text-teal-600 dark:text-[#00FFA3]"
                          aria-label={`${item.label} visited`}
                        />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="space-y-4 border-t border-slate-200/80 pt-6 dark:border-white/10">
            <p className="font-mono text-xs tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Connect
            </p>
            <div className="grid grid-cols-2 gap-3">
              {settings.social_urls.linkedin && (
                <a
                  href={settings.social_urls.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMenu}
                  aria-label="LinkedIn Profile"
                  className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-slate-200/80 bg-white/75 px-4 py-3 text-sm font-semibold text-slate-800 transition-colors duration-200 hover:border-teal-500 hover:text-teal-700 dark:border-white/15 dark:bg-white/[0.05] dark:text-slate-100 dark:hover:border-teal-400 dark:hover:text-[#00FFA3]"
                >
                  <FaLinkedin className="h-5 w-5" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              )}
              {settings.social_urls.github && (
                <a
                  href={settings.social_urls.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMenu}
                  aria-label="GitHub Profile"
                  className="flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-slate-200/80 bg-white/75 px-4 py-3 text-sm font-semibold text-slate-800 transition-colors duration-200 hover:border-teal-500 hover:text-teal-700 dark:border-white/15 dark:bg-white/[0.05] dark:text-slate-100 dark:hover:border-teal-400 dark:hover:text-[#00FFA3]"
                >
                  <FaGithub className="h-5 w-5" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              )}
            </div>
            <Link
              to="/admin"
              onClick={closeMenu}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300/80 bg-white/60 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin Panel</span>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
