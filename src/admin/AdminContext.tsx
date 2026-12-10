import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../lib/api';
import type { AdminUserPublic, AuthDiagnostics, AuthMeResponse } from '../types/cms';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error';
  message: string;
}

interface ConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  resolve: (value: boolean) => void;
}

interface AdminContextValue {
  user: AdminUserPublic | null;
  setupRequired: boolean;
  loadingAuth: boolean;
  authError: string | null;
  diagnostics: AuthDiagnostics | null;
  refreshAuth: () => Promise<void>;
  setAuthenticatedUser: (user: AdminUserPublic | null) => void;
  logout: () => Promise<void>;
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
  askConfirm: (opts: {
    title: string;
    description: string;
    confirmLabel?: string;
    destructive?: boolean;
  }) => Promise<boolean>;
  isDirty: boolean;
  setIsDirty: (dirty: boolean) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUserPublic | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<AuthDiagnostics | null>(null);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const refreshAuth = useCallback(async () => {
    setLoadingAuth(true);
    setAuthError(null);
    try {
      const res = await api.get<AuthMeResponse>('/api/auth/me');
      setUser(res.authenticated ? res.user : null);
      setSetupRequired(Boolean(res.setupRequired));
      setDiagnostics(res.diagnostics ?? null);
    } catch (err) {
      setUser(null);
      setDiagnostics(null);
      setAuthError(
        err instanceof Error ? err.message : 'Unable to reach authentication service.'
      );
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  // Warn on tab close/refresh when form has unsaved edits
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const notifySuccess = useCallback((message: string) => pushToast('success', message), [pushToast]);
  const notifyError = useCallback((message: string) => pushToast('error', message), [pushToast]);

  const askConfirm = useCallback(
    (opts: {
      title: string;
      description: string;
      confirmLabel?: string;
      destructive?: boolean;
    }) => {
      return new Promise<boolean>((resolve) => {
        setConfirmState({
          title: opts.title,
          description: opts.description,
          confirmLabel: opts.confirmLabel || 'Confirm',
          destructive: opts.destructive,
          resolve,
        });
      });
    },
    []
  );

  const handleConfirmDecision = (accepted: boolean) => {
    if (confirmState) {
      confirmState.resolve(accepted);
      setConfirmState(null);
    }
  };

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // Clear client state even if session already expired
    }
    setUser(null);
    setIsDirty(false);
  }, []);

  return (
    <AdminContext.Provider
      value={{
        user,
        setupRequired,
        loadingAuth,
        authError,
        diagnostics,
        refreshAuth,
        setAuthenticatedUser: (u) => {
          setUser(u);
          if (u) {
            setSetupRequired(false);
            setAuthError(null);
          }
        },
        logout,
        notifySuccess,
        notifyError,
        askConfirm,
        isDirty,
        setIsDirty,
      }}
    >
      {children}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed right-4 bottom-4 z-[120] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur-md ${
              toast.type === 'success'
                ? 'border-emerald-500/40 bg-slate-900/95 text-emerald-200'
                : 'border-rose-500/40 bg-slate-900/95 text-rose-200'
            }`}
          >
            <div>
              <span className="mr-2 font-mono text-xs uppercase">
                {toast.type === 'success' ? 'Saved' : 'Error'}
              </span>
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              Close
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation Dialog */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-100 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">{confirmState.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {confirmState.description}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => handleConfirmDecision(false)}
                className="min-h-[42px] rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDecision(true)}
                className={`min-h-[42px] rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer ${
                  confirmState.destructive
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-teal-500 text-slate-950 hover:bg-teal-400'
                }`}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
