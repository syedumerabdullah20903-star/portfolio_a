import { X } from 'lucide-react';
import { useEffect } from 'react';

interface WelcomeToastProps {
  visible: boolean;
  onDismiss: () => void;
}

export function WelcomeToast({ visible, onDismiss }: WelcomeToastProps) {
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(onDismiss, 7000);
    return () => window.clearTimeout(timer);
  }, [visible, onDismiss]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex max-w-xs items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 shadow-lg dark:border-slate-700 dark:bg-[#111A2E] dark:text-[#F5F7FA]"
    >
      <p className="text-xs leading-snug">
        Welcome back to Syed Umer Abdullah&apos;s portfolio.
      </p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss welcome message"
        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
