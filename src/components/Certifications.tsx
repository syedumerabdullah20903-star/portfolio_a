import { Cpu, Database } from 'lucide-react';
import type { CertificationItem } from '../types/cms';

const CERT_ICONS = [Database, Cpu] as const;

export function Certifications({ items }: { items: CertificationItem[] }) {
  if (items.length === 0) return null;

  return (
    <section
      id="certifications"
      data-section="certifications"
      aria-labelledby="certifications-heading"
      className="flex min-h-[85dvh] items-center bg-transparent py-24 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto max-w-3xl">
          <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Credentials
          </p>
          <h2
            id="certifications-heading"
            data-reveal-title
            className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-6xl"
          >
            Certifications
          </h2>

          <div data-reveal-cards className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {items.map((cert, index) => {
              const Icon = CERT_ICONS[index % CERT_ICONS.length];
              return (
                <article
                  key={cert.id}
                  data-reveal-card
                  className="group flex items-center justify-between gap-5 rounded-2xl border border-slate-200/80 bg-white/75 p-7 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] dark:border-white/10 dark:bg-white/[0.03] sm:p-8"
                >
                  <div>
                    <p className="font-mono text-xs text-teal-700 dark:text-teal-400">
                      {cert.category}
                      {cert.date_label ? ` · ${cert.date_label}` : ''}
                    </p>
                    <h3 className="mt-2 font-display text-xl font-bold text-slate-950 dark:text-white">
                      {cert.title}
                    </h3>
                    {cert.issuer && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {cert.issuer}
                      </p>
                    )}
                  </div>

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-teal-700 transition-colors duration-300 group-hover:border-teal-500/50 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#00FFA3]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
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
