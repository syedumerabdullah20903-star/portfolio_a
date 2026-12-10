import { Moon, Sun } from 'lucide-react';
import type { PortfolioTheme } from '../hooks/useLocalStorage';

interface ThemeToggleProps {
  theme: PortfolioTheme;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-slate-300 bg-white/80 px-3.5 py-2 text-xs font-medium text-slate-800 backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:border-teal-500 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:border-white/20 dark:bg-white/[0.03] dark:text-white dark:hover:border-teal-400 dark:hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-[#00FFA3]" aria-hidden="true" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
}
