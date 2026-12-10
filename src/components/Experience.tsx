import type { ExperienceItem } from '../types/cms';

export function Experience({ items }: { items: ExperienceItem[] }) {
  if (items.length === 0) return null;

  return (
    <section
      id="experience"
      data-section="experience"
      aria-labelledby="experience-heading"
      className="flex min-h-[100dvh] items-center bg-transparent py-24 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto max-w-3xl">
          <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Internship &amp; Roles
          </p>
          <h2
            id="experience-heading"
            data-reveal-title
            className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-6xl"
          >
            Experience
          </h2>

          <div data-reveal-cards className="mt-8 space-y-6">
            {items.map((item) => (
              <article
                key={item.id}
                data-reveal-card
                className="rounded-2xl border border-slate-200/80 border-l-2 border-l-teal-500 bg-white/75 p-7 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] dark:border-white/10 dark:border-l-[#00FFA3] dark:bg-white/[0.03] sm:p-9"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 pb-5 dark:border-white/10 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3.5">
                    {item.company_logo_url && (
                      <img
                        src={item.company_logo_url}
                        alt={item.company}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 shrink-0 rounded-xl object-cover border border-slate-200 dark:border-white/10"
                      />
                    )}
                    <div>
                      <h3 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                        {item.company}
                      </h3>
                      <p className="mt-1 font-mono text-sm text-teal-700 dark:text-teal-400">
                        {item.job_title}
                      </p>
                    </div>
                  </div>
                  {(item.employment_dates || item.is_current) && (
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.employment_dates}
                      {item.is_current ? ' · Current' : ''}
                    </p>
                  )}
                </div>

                {item.responsibilities.length > 0 && (
                  <ul data-reveal-lines className="mt-6 space-y-4">
                    {item.responsibilities.map((bullet, idx) => (
                      <li
                        key={`${item.id}-b-${idx}`}
                        data-reveal-line
                        className="flex items-start gap-3 text-base leading-relaxed text-slate-700 dark:text-slate-300 md:text-lg"
                      >
                        <span
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 dark:bg-[#00FFA3]"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
