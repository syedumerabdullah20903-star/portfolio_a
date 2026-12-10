/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Loader2 } from 'lucide-react';
import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AdminProvider, useAdmin } from './admin/AdminContext';
import { PublicPortfolio } from './pages/PublicPortfolio';

const AdminLayout = lazy(() =>
  import('./admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = lazy(() =>
  import('./admin/pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminOverviewPage = lazy(() =>
  import('./admin/pages/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const ProjectsManager = lazy(() =>
  import('./admin/pages/ProjectsManager').then((m) => ({ default: m.ProjectsManager }))
);
const HeroEditorPage = lazy(() =>
  import('./admin/pages/HeroAboutEditors').then((m) => ({ default: m.HeroEditorPage }))
);
const AboutEditorPage = lazy(() =>
  import('./admin/pages/HeroAboutEditors').then((m) => ({ default: m.AboutEditorPage }))
);
const SkillsManagerPage = lazy(() =>
  import('./admin/pages/ProfileSectionsManagers').then((m) => ({ default: m.SkillsManagerPage }))
);
const ExperienceManagerPage = lazy(() =>
  import('./admin/pages/ProfileSectionsManagers').then((m) => ({
    default: m.ExperienceManagerPage,
  }))
);
const EducationManagerPage = lazy(() =>
  import('./admin/pages/ProfileSectionsManagers').then((m) => ({
    default: m.EducationManagerPage,
  }))
);
const CertificationsManagerPage = lazy(() =>
  import('./admin/pages/ProfileSectionsManagers').then((m) => ({
    default: m.CertificationsManagerPage,
  }))
);
const ServicesManagerPage = lazy(() =>
  import('./admin/pages/ProfileSectionsManagers').then((m) => ({
    default: m.ServicesManagerPage,
  }))
);
const TestimonialsManagerPage = lazy(() =>
  import('./admin/pages/ProfileSectionsManagers').then((m) => ({
    default: m.TestimonialsManagerPage,
  }))
);
const ContactManagerPage = lazy(() =>
  import('./admin/pages/ContactResumeSettingsPages').then((m) => ({
    default: m.ContactManagerPage,
  }))
);
const ResumeManagerPage = lazy(() =>
  import('./admin/pages/ContactResumeSettingsPages').then((m) => ({
    default: m.ResumeManagerPage,
  }))
);
const MediaLibraryPage = lazy(() =>
  import('./admin/pages/ContactResumeSettingsPages').then((m) => ({
    default: m.MediaLibraryPage,
  }))
);
const GlobalSettingsPage = lazy(() =>
  import('./admin/pages/ContactResumeSettingsPages').then((m) => ({
    default: m.GlobalSettingsPage,
  }))
);
const AdminProfilePage = lazy(() =>
  import('./admin/pages/ContactResumeSettingsPages').then((m) => ({
    default: m.AdminProfilePage,
  }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);

function FullscreenLoader() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#050811] text-slate-300">
      <Loader2 className="h-6 w-6 animate-spin text-[#00FFA3]" />
    </div>
  );
}

function RequireAdminAuth({ children }: { children: ReactNode }) {
  const { user, loadingAuth } = useAdmin();
  if (loadingAuth) return <FullscreenLoader />;
  if (!user) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

function RequireSuperAdmin({ children }: { children: ReactNode }) {
  const { user } = useAdmin();
  if (user?.role !== 'super_admin') return <Navigate to="/admin/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Suspense fallback={<FullscreenLoader />}>
      <Routes>
        <Route path="/" element={<PublicPortfolio />} />
        <Route path="/projects/:slug" element={<ProjectDetailPage />} />

        <Route
          element={
            <AdminProvider>
              <Outlet />
            </AdminProvider>
          }
        >
          <Route path="/admin/login" element={<AdminLoginPage />} />

          <Route
            path="/admin"
            element={
              <RequireAdminAuth>
                <AdminLayout />
              </RequireAdminAuth>
            }
          >
            <Route index element={<AdminOverviewPage />} />
            <Route path="dashboard" element={<AdminOverviewPage />} />
            <Route path="projects" element={<ProjectsManager />} />
            <Route path="hero" element={<HeroEditorPage />} />
            <Route path="about" element={<AboutEditorPage />} />
            <Route path="skills" element={<SkillsManagerPage />} />
            <Route path="experience" element={<ExperienceManagerPage />} />
            <Route path="education" element={<EducationManagerPage />} />
            <Route path="certifications" element={<CertificationsManagerPage />} />
            <Route path="services" element={<ServicesManagerPage />} />
            <Route path="testimonials" element={<TestimonialsManagerPage />} />
            <Route path="contact" element={<ContactManagerPage />} />
            <Route path="resume" element={<ResumeManagerPage />} />
            <Route path="media" element={<MediaLibraryPage />} />
            <Route
              path="settings"
              element={
                <RequireSuperAdmin>
                  <GlobalSettingsPage />
                </RequireSuperAdmin>
              }
            />
            <Route path="profile" element={<AdminProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
