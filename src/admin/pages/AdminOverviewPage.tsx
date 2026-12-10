import { ArrowRight, Plus, Settings, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import type { AdminOverviewStats } from '../../types/cms';
import { useAdmin } from '../AdminContext';
import { AdminPageHeader, AdminSectionCard, StatCard } from '../components/AdminUI';

export function AdminOverviewPage() {
  const { notifyError } = useAdmin();
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get<AdminOverviewStats>('/api/admin/overview')
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) notifyError(err instanceof Error ? err.message : 'Failed to load overview');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notifyError]);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Dashboard Overview"
        description="Manage portfolio content, projects, media, and SEO settings in real time."
        actions={
          <>
            <Link
              to="/admin/projects"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Manage Projects</span>
            </Link>
            <Link
              to="/admin/settings"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-teal-400 whitespace-nowrap"
            >
              <Settings className="h-4 w-4" />
              <span>Global Settings</span>
            </Link>
          </>
        }
      />

      {loading || !stats ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-slate-800 bg-[#0B1120]"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <StatCard label="Total Projects" value={stats.totalProjects} accent />
            <StatCard label="Published Projects" value={stats.publishedProjects} />
            <StatCard label="Draft Projects" value={stats.draftProjects} />
            <StatCard label="Skills & Interests" value={stats.totalSkills} />
            <StatCard label="Experience Entries" value={stats.totalExperience} />
            <StatCard label="Education Entries" value={stats.totalEducation} />
            <StatCard label="Media Assets" value={stats.totalMedia} />
            <StatCard label="Unread Messages" value={stats.unreadMessages} />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <AdminSectionCard
                title="Quick Actions"
                description="Jump directly to common publishing workflows."
              >
                <div className="grid grid-cols-1 gap-2.5">
                  <Link
                    to="/admin/projects"
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm font-medium text-slate-200 hover:border-teal-500/50"
                  >
                    <span>Add or Publish a Project</span>
                    <ArrowRight className="h-4 w-4 text-[#00FFA3]" />
                  </Link>
                  <Link
                    to="/admin/hero"
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm font-medium text-slate-200 hover:border-teal-500/50"
                  >
                    <span>Edit Hero Headline &amp; CTAs</span>
                    <ArrowRight className="h-4 w-4 text-[#00FFA3]" />
                  </Link>
                  <Link
                    to="/admin/resume"
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm font-medium text-slate-200 hover:border-teal-500/50"
                  >
                    <span>Upload or Replace Resume PDF</span>
                    <Upload className="h-4 w-4 text-[#00FFA3]" />
                  </Link>
                  <Link
                    to="/admin/media"
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm font-medium text-slate-200 hover:border-teal-500/50"
                  >
                    <span>Browse &amp; Upload Media Assets</span>
                    <ArrowRight className="h-4 w-4 text-[#00FFA3]" />
                  </Link>
                </div>

                <div className="mt-5 rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-400 space-y-1">
                  <p>
                    Database:{' '}
                    <span className="font-mono text-slate-200">
                      {stats.databaseDriver === 'postgresql' ? 'PostgreSQL' : 'SQLite (.data/portfolio.db)'}
                    </span>
                  </p>
                  <p>
                    Media Storage:{' '}
                    <span className="font-mono text-slate-200">{stats.storageProvider}</span>
                  </p>
                </div>
              </AdminSectionCard>
            </div>

            <div className="lg:col-span-7">
              <AdminSectionCard
                title="Recent Content Updates"
                description="Audit trail of recent publishing, edits, and configuration changes."
              >
                {stats.recentRevisions.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    No content revisions recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/80">
                    {stats.recentRevisions.map((rev) => (
                      <div
                        key={rev.id}
                        className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-200">{rev.summary}</p>
                          <p className="text-xs text-slate-500">
                            {rev.entity_type} · {rev.action} · {rev.actor_email}
                          </p>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-slate-500 shrink-0">
                          {new Date(rev.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </AdminSectionCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
