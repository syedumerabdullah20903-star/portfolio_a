import { ArrowUpRight, ExternalLink, FileDown, FolderGit2, Layers, Quote } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  EducationItem,
  ProjectItem,
  ResumeSettingsData,
  ServiceItem,
  TestimonialItem,
} from '../types/cms';

export function ProjectsSection({
  projects,
  defaultCoverUrl,
}: {
  projects: ProjectItem[];
  defaultCoverUrl?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))],
    [projects]
  );

  const visibleProjects = useMemo(() => {
    if (selectedCategory === 'All') return projects;
    return projects.filter((p) => p.category === selectedCategory);
  }, [projects, selectedCategory]);

  if (projects.length === 0) return null;

  return (
    <section
      id="projects"
      data-section="projects"
      aria-labelledby="projects-heading"
      className="flex min-h-[85dvh] items-center bg-transparent py-24 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
                Selected Work
              </p>
              <h2
                id="projects-heading"
                data-reveal-title
                className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-6xl"
              >
                Projects
              </h2>
            </div>

            {categories.length > 2 && (
              <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/80 bg-white/75 p-1 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04]">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-teal-500 text-slate-950 font-semibold'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            data-reveal-cards
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {visibleProjects.map((project) => {
              const cover = project.cover_image_url || defaultCoverUrl;
              return (
                <article
                  key={project.id}
                  data-reveal-card
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.18)] dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <Link
                    to={`/projects/${project.slug}`}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-900"
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-[#071422] to-teal-950/60 p-6 text-center">
                        <span className="font-display text-lg font-bold text-teal-300">
                          {project.title}
                        </span>
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-xs text-teal-700 dark:text-teal-400">
                        <span>{project.category}</span>
                        {project.featured && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Featured</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-2 font-display text-xl font-bold text-slate-950 dark:text-white">
                        <Link
                          to={`/projects/${project.slug}`}
                          className="hover:text-teal-700 dark:hover:text-[#00FFA3]"
                        >
                          {project.title}
                        </Link>
                      </h3>

                      <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {project.short_description}
                      </p>

                      {project.technologies.length > 0 && (
                        <p className="mt-4 font-mono text-xs text-slate-500 dark:text-slate-400">
                          {project.technologies.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
                      <Link
                        to={`/projects/${project.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-[#00FFA3]"
                      >
                        <span>Case Study</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>

                      {project.github_url && (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                        >
                          <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Code</span>
                        </a>
                      )}

                      {project.live_url && (
                        <a
                          href={project.live_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Live</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function EducationSection({ education }: { education: EducationItem[] }) {
  if (education.length === 0) return null;

  return (
    <section
      id="education"
      data-section="education"
      aria-labelledby="education-heading"
      className="flex min-h-[70dvh] items-center bg-transparent py-20 sm:py-28"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto max-w-4xl">
          <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Academic Background
          </p>
          <h2
            id="education-heading"
            data-reveal-title
            className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-6xl"
          >
            Education
          </h2>

          <div data-reveal-cards className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {education.map((edu) => (
              <article
                key={edu.id}
                data-reveal-card
                className="rounded-2xl border border-slate-200/80 bg-white/75 p-7 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-teal-700 dark:text-teal-400 tabular-nums">
                      {edu.dates}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-bold text-slate-950 dark:text-white">
                      {edu.degree}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                      {edu.institution}
                    </p>
                  </div>
                  {edu.institution_logo_url && (
                    <img
                      src={edu.institution_logo_url}
                      alt={edu.institution}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 shrink-0 rounded-xl object-cover border border-slate-200 dark:border-white/10"
                    />
                  )}
                </div>
                {edu.description && (
                  <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {edu.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection({ services }: { services: ServiceItem[] }) {
  if (services.length === 0) return null;

  return (
    <section
      id="services"
      data-section="services"
      aria-labelledby="services-heading"
      className="flex min-h-[75dvh] items-center bg-transparent py-24 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto max-w-5xl">
          <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Advisory &amp; Capabilities
          </p>
          <h2
            id="services-heading"
            data-reveal-title
            className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-6xl"
          >
            Services
          </h2>

          <div data-reveal-cards className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {services.map((svc) => (
              <article
                key={svc.id}
                data-reveal-card
                className="rounded-2xl border border-slate-200/80 bg-white/75 p-7 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-teal-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#00FFA3]">
                  {svc.icon_url ? (
                    <img src={svc.icon_url} alt="" className="h-6 w-6 object-contain" />
                  ) : (
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-slate-950 dark:text-white">
                  {svc.title}
                </h3>
                {svc.description && (
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {svc.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function TestimonialsSection({ testimonials }: { testimonials: TestimonialItem[] }) {
  if (testimonials.length === 0) return null;

  return (
    <section
      id="testimonials"
      data-section="testimonials"
      aria-labelledby="testimonials-heading"
      className="flex min-h-[75dvh] items-center bg-transparent py-24 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto max-w-5xl">
          <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Endorsements
          </p>
          <h2
            id="testimonials-heading"
            data-reveal-title
            className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-6xl"
          >
            Testimonials
          </h2>

          <div data-reveal-cards className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {testimonials.map((t) => (
              <blockquote
                key={t.id}
                data-reveal-card
                className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/80 bg-white/75 p-7 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.03]"
              >
                <div>
                  <Quote className="h-5 w-5 text-teal-600 dark:text-[#00FFA3]" aria-hidden="true" />
                  <p className="mt-4 text-base leading-relaxed text-slate-700 dark:text-slate-200">
                    &ldquo;{t.testimonial_text}&rdquo;
                  </p>
                </div>

                <footer className="flex items-center gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
                  {t.client_image_url && (
                    <img
                      src={t.client_image_url}
                      alt={t.client_name}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  )}
                  <div>
                    <p className="font-display text-sm font-bold text-slate-950 dark:text-white">
                      {t.client_name}
                    </p>
                    {t.designation && (
                      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        {t.designation}
                      </p>
                    )}
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ResumeBanner({ resume }: { resume: ResumeSettingsData }) {
  if (!resume.is_visible || !resume.file_url) return null;

  return (
    <section aria-label="Curriculum Vitae Download" className="bg-transparent py-10">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto flex flex-col items-start justify-between gap-4 rounded-2xl border border-teal-500/30 bg-white/80 p-6 backdrop-blur-xl dark:bg-white/[0.03] sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
              Curriculum Vitae
            </p>
            <p className="mt-1 font-display text-xl font-bold text-slate-950 dark:text-white">
              {resume.file_name || 'Resume PDF'}
            </p>
          </div>
          <a
            href={resume.file_url}
            target="_blank"
            rel="noopener noreferrer"
            download={resume.file_name || 'resume.pdf'}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-teal-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-teal-400 whitespace-nowrap shrink-0"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>{resume.button_text || 'Download Resume'}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
