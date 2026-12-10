import { ArrowLeft, ExternalLink, FolderGit2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import type { ProjectItem } from '../types/cms';

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [project, setProject] = useState<ProjectItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setNotFound(false);
    api
      .get<ProjectItem>(`/api/portfolio/projects/${encodeURIComponent(slug)}`)
      .then((data) => {
        setProject(data);
        document.title = data.seo_title || `${data.title} — Portfolio`;
        const desc = document.querySelector('meta[name="description"]');
        if (desc && (data.seo_description || data.short_description)) {
          desc.setAttribute('content', data.seo_description || data.short_description);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#050505] text-slate-300">
        Loading project...
      </div>
    );
  }

  if (notFound || !project) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#050505] px-4 text-center text-slate-200">
        <h1 className="font-display text-3xl font-bold text-white">Project Not Found</h1>
        <p className="text-sm text-slate-400">
          This project may be unpublished or does not exist.
        </p>
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-teal-500 px-6 py-2.5 text-sm font-semibold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Portfolio</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#050505] text-slate-100">
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/#projects"
          className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold text-teal-400 hover:text-[#00FFA3]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Portfolio</span>
        </Link>

        <header className="mt-8">
          <p className="font-mono text-xs tracking-wider text-teal-400 uppercase">
            {project.category}
            {project.featured ? ' · Featured Case Study' : ''}
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {project.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-300">
            {project.short_description}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#00FFA3] px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-300"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Live Demo</span>
              </a>
            )}
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                <FolderGit2 className="h-4 w-4" />
                <span>Source Repository</span>
              </a>
            )}
          </div>
        </header>

        {project.cover_image_url && (
          <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
            <img
              src={project.cover_image_url}
              alt={project.title}
              referrerPolicy="no-referrer"
              className="max-h-[480px] w-full object-cover"
            />
          </div>
        )}

        {project.technologies.length > 0 && (
          <div className="mt-8 border-y border-white/10 py-4">
            <p className="font-mono text-xs text-slate-400">
              Technologies: <span className="text-slate-200">{project.technologies.join(' · ')}</span>
            </p>
          </div>
        )}

        {project.full_description && (
          <article className="mt-8 space-y-4 text-base leading-relaxed text-slate-300 whitespace-pre-line">
            {project.full_description}
          </article>
        )}

        {project.gallery_images.length > 0 && (
          <section className="mt-12 space-y-6">
            <h2 className="font-display text-2xl font-bold text-white">Gallery</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {project.gallery_images.map((img) => (
                <figure
                  key={img.id}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
                >
                  <img
                    src={img.url}
                    alt={img.caption || project.title}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  {img.caption && (
                    <figcaption className="px-4 py-3 text-xs text-slate-400">
                      {img.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
