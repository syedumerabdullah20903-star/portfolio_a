import { useCallback, useEffect, useState } from 'react';
import type { SectionId } from '../data/portfolio';

export type PortfolioTheme = 'dark' | 'light';
export type VisitedSections = Partial<Record<SectionId, boolean>>;

// Strictly limited to the three required localStorage keys.
const KEY_THEME = 'portfolio_theme';
const KEY_VISITED = 'portfolio_visited';
const KEY_LAST_VISIT = 'portfolio_last_visit';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * Safely reads a string from localStorage.
 * Guarded with typeof window !== "undefined" and try/catch to prevent SSR/hydration or privacy-mode errors.
 */
function safeGetItem(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Safely writes a string to localStorage.
 * Guarded with typeof window !== "undefined" and try/catch.
 */
function safeSetItem(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully.
  }
}

/**
 * Manages the three persisted portfolio localStorage keys:
 * 1. "portfolio_theme" ("dark" | "light")
 * 2. "portfolio_visited" (Record<SectionId, boolean>)
 * 3. "portfolio_last_visit" (timestamp in ms; surfaces welcome-back toast after 24h)
 *
 * All reads happen inside useEffect (never during render) to avoid hydration mismatches.
 */
export function usePortfolioStorage() {
  // Default to "dark" matching the initial <html class="dark"> state so first paint has zero flash.
  const [theme, setTheme] = useState<PortfolioTheme>('dark');
  const [visited, setVisited] = useState<VisitedSections>({});
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);

  // Sync theme, visited map, and last-visit check on client mount only.
  useEffect(() => {
    // 1. Theme initialization ("dark" on first visit if absent)
    const storedTheme = safeGetItem(KEY_THEME);
    const resolvedTheme: PortfolioTheme =
      storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'dark';

    if (!storedTheme) {
      safeSetItem(KEY_THEME, 'dark');
    }

    setTheme(resolvedTheme);
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');

    // 2. Visited sections restoration
    const storedVisited = safeGetItem(KEY_VISITED);
    if (storedVisited) {
      try {
        const parsed = JSON.parse(storedVisited) as VisitedSections;
        if (parsed && typeof parsed === 'object') {
          setVisited(parsed);
        }
      } catch {
        // Ignore malformed JSON gracefully.
      }
    }

    // 3. Last visit timestamp check (> 24h triggers non-intrusive welcome-back toast)
    const now = Date.now();
    const storedLastVisit = safeGetItem(KEY_LAST_VISIT);
    if (storedLastVisit) {
      const previousTimestamp = Number(storedLastVisit);
      if (
        Number.isFinite(previousTimestamp) &&
        previousTimestamp > 0 &&
        now - previousTimestamp >= TWENTY_FOUR_HOURS_MS
      ) {
        setShowWelcomeBack(true);
      }
    }
    safeSetItem(KEY_LAST_VISIT, String(now));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: PortfolioTheme = prev === 'dark' ? 'light' : 'dark';
      safeSetItem(KEY_THEME, next);
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      return next;
    });
  }, []);

  const markSectionVisited = useCallback((sectionId: SectionId) => {
    setVisited((prev) => {
      if (prev[sectionId]) return prev;
      const next: VisitedSections = { ...prev, [sectionId]: true };
      safeSetItem(KEY_VISITED, JSON.stringify(next));
      return next;
    });
  }, []);

  const dismissWelcomeBack = useCallback(() => {
    setShowWelcomeBack(false);
  }, []);

  return {
    theme,
    toggleTheme,
    visited,
    markSectionVisited,
    showWelcomeBack,
    dismissWelcomeBack,
  };
}
