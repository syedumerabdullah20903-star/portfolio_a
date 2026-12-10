import {
  Award,
  Briefcase,
  ExternalLink,
  FileText,
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from './AdminContext';

interface NavEntry {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  superAdminOnly?: boolean;
}

const ADMIN_NAV: NavEntry[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
  { to: '/admin/hero', label: 'Hero Section', icon: Sparkles },
  { to: '/admin/about', label: 'About Section', icon: User },
  { to: '/admin/skills', label: 'Skills', icon: Wrench },
  { to: '/admin/experience', label: 'Experience', icon: Briefcase },
  { to: '/admin/education', label: 'Education', icon: GraduationCap },
  { to: '/admin/certifications', label: 'Certifications', icon: Award },
  { to: '/admin/services', label: 'Services', icon: Layers },
  { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { to: '/admin/contact', label: 'Contact & Inbox', icon: Mail },
  { to: '/admin/resume', label: 'Resume / CV', icon: FileText },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
  { to: '/admin/settings', label: 'Global & SEO', icon: Settings, superAdminOnly: true },
  { to: '/admin/profile', label: 'Account', icon: Shield },
];

export function AdminLayout() {
  const { user, logout, isDirty, setIsDirty, askConfirm, notifySuccess } = useAdmin();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quickJump, setQuickJump] = useState('');

  const visibleNav = useMemo(() => {
    return ADMIN_NAV.filter((item) => {
      if (item.superAdminOnly && user?.role !== 'super_admin') return false;
      if (quickJump.trim()) {
        return item.label.toLowerCase().includes(quickJump.trim().toLowerCase());
      }
      return true;
    });
  }, [user?.role, quickJump]);

  const handleNavigate = async (to: string) => {
    if (location.pathname === to) {
      setDrawerOpen(false);
      return;
    }
    if (isDirty) {
      const ok = await askConfirm({
        title: 'Discard unsaved changes?',
        description:
          'You have unsaved edits on this page. Leaving now will discard those changes.',
        confirmLabel: 'Discard & Leave',
        destructive: true,
      });
      if (!ok) return;
      setIsDirty(false);
    }
    setDrawerOpen(false);
    navigate(to);
  };

  const handleLogout = async () => {
    await logout();
    notifySuccess('Signed out of Admin Panel');
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#070B14] text-slate-200">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <button
          type="button"
          onClick={() => void handleNavigate('/admin')}
          className="text-left font-display text-base font-bold tracking-tight text-white cursor-pointer whitespace-nowrap"
        >
          Portfolio Admin
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
          aria-label="Close navigation drawer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={quickJump}
            onChange={(e) => setQuickJump(e.target.value)}
            placeholder="Filter sections..."
            aria-label="Filter admin sections"
            className="w-full rounded-lg border border-slate-800 bg-slate-950/70 py-2 pr-3 pl-9 text-xs text-slate-200 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
          />
        </div>
      </div>

      <nav aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/admin'
              ? location.pathname === '/admin' || location.pathname === '/admin/dashboard'
              : location.pathname.startsWith(item.to);
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => void handleNavigate(item.to)}
              className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-teal-500/15 text-[#00FFA3]'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4 space-y-2">
        <button
          type="button"
          onClick={() => void handleNavigate('/')}
          className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs font-medium text-slate-300 hover:border-teal-500/50 hover:text-white cursor-pointer"
        >
          <span>View Live Portfolio</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#050811] text-slate-100">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-800 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-h-[100dvh] flex-col lg:pl-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-800 bg-[#050811]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-200 hover:border-teal-500 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium text-slate-400">
              {ADMIN_NAV.find((n) =>
                n.to === '/admin'
                  ? location.pathname === '/admin'
                  : location.pathname.startsWith(n.to)
              )?.label || 'Admin'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden items-center gap-2.5 sm:flex">
                <div className="text-right">
                  <p className="text-xs font-semibold text-white">{user.name}</p>
                  <p className="font-mono text-[11px] text-slate-400">{user.role}</p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-rose-500/60 hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
