import { ArrowUpRight, Check, Copy, Loader2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import { useMagneticButton } from '../hooks/useScrollAnimations';
import { api } from '../lib/api';
import type { ContactSettingsData } from '../types/cms';
import { MagneticButton } from './MagneticButton';

type ContactFieldId = 'email' | 'phone' | 'location';

export function Contact({ contact }: { contact: ContactSettingsData }) {
  const [copiedId, setCopiedId] = useState<ContactFieldId | null>(null);
  const emailLinkRef = useRef<HTMLAnchorElement>(null);
  const phoneLinkRef = useRef<HTMLAnchorElement>(null);

  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState('');
  const [sendError, setSendError] = useState('');

  useMagneticButton(emailLinkRef, undefined, 0.16, 0.16);
  useMagneticButton(phoneLinkRef, undefined, 0.18, 0.18);

  if (!contact.is_visible) return null;

  const handleCopy = async (id: ContactFieldId, value: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else if (typeof document !== 'undefined') {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'absolute';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      // Ignore clipboard permission denials gracefully.
    }
  };

  const handleSubmitMessage = async (e: FormEvent) => {
    e.preventDefault();
    setSendError('');
    setSentNotice('');
    setSending(true);
    try {
      await api.post('/api/portfolio/contact', {
        name,
        email: senderEmail,
        subject,
        message,
      });
      setName('');
      setSenderEmail('');
      setSubject('');
      setMessage('');
      setSentNotice('Message delivered successfully.');
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="contact"
      data-section="contact"
      aria-labelledby="contact-heading"
      className="flex min-h-[85dvh] items-center bg-transparent py-24 sm:py-32"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-auto">
          <p className="font-mono text-xs tracking-wider text-teal-700 uppercase dark:text-teal-400">
            {contact.kicker || 'Get In Touch'}
          </p>
          <h2
            id="contact-heading"
            data-reveal-title
            className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-6xl"
          >
            {contact.heading}
          </h2>
          {contact.description && (
            <p className="mt-3 max-w-2xl text-base text-slate-600 dark:text-slate-300">
              {contact.description}
            </p>
          )}

          <div data-reveal-cards className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Email Card */}
            <div
              data-reveal-card
              className="group flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/80 bg-white/75 p-7 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] dark:border-white/10 dark:bg-white/[0.03] lg:col-span-5"
            >
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-teal-700 dark:text-teal-400">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Email</span>
                </div>
                <a
                  ref={emailLinkRef}
                  href={`mailto:${contact.email}`}
                  className="mt-3 inline-flex items-center gap-2 break-all font-display text-lg font-bold text-slate-950 transition-colors duration-300 hover:text-teal-700 dark:text-white dark:hover:text-[#00FFA3] sm:text-xl"
                >
                  <span>{contact.email}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => void handleCopy('email', contact.email)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-800 transition-all duration-300 hover:border-teal-500 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:border-white/20 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === 'email' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-teal-600 dark:text-[#00FFA3]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Phone Card */}
            {contact.phone && (
              <div
                data-reveal-card
                className="group flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/80 bg-white/75 p-7 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] dark:border-white/10 dark:bg-white/[0.03] lg:col-span-4"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs text-teal-700 dark:text-teal-400">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>Phone</span>
                  </div>
                  <a
                    ref={phoneLinkRef}
                    href={`tel:${contact.phone}`}
                    className="mt-3 inline-flex min-h-[44px] items-center gap-2 font-display text-xl font-bold tabular-nums text-slate-950 transition-colors duration-300 hover:text-teal-700 dark:text-white dark:hover:text-[#00FFA3] sm:text-2xl"
                  >
                    <span>{contact.phone}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => void handleCopy('phone', contact.phone)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-800 transition-all duration-300 hover:border-teal-500 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:border-white/20 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedId === 'phone' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-teal-600 dark:text-[#00FFA3]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Phone</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Location Card */}
            {contact.location && (
              <div
                data-reveal-card
                className="group flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/80 bg-white/75 p-7 shadow-2xl backdrop-blur-xl transition-all duration-300 hover:border-teal-500/50 hover:shadow-[0_0_30px_rgba(20,184,166,0.15)] dark:border-white/10 dark:bg-white/[0.03] lg:col-span-3"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs text-teal-700 dark:text-teal-400">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    <span>Location</span>
                  </div>
                  <p className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white sm:text-xl">
                    {contact.location}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => void handleCopy('location', contact.location)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-800 transition-all duration-300 hover:border-teal-500 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 dark:border-white/20 dark:bg-white/[0.03] dark:text-white dark:hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedId === 'location' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-teal-600 dark:text-[#00FFA3]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Location</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {contact.show_contact_form && (
            <form
              onSubmit={(e) => void handleSubmitMessage(e)}
              className="mt-8 rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.03] sm:p-8"
            >
              <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                {contact.contact_form_heading || 'Send a Direct Message'}
              </h3>

              {sentNotice && (
                <p role="status" className="mt-3 text-xs font-medium text-teal-700 dark:text-[#00FFA3]">
                  {sentNotice}
                </p>
              )}
              {sendError && (
                <p role="alert" className="mt-3 text-xs font-medium text-rose-500">
                  {sendError}
                </p>
              )}

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white/90 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                />
                <input
                  type="email"
                  required
                  placeholder={contact.contact_form_email_label || 'Your Email'}
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white/90 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Subject (Optional)"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white/90 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                />
              </div>

              <textarea
                required
                rows={3}
                placeholder={contact.contact_form_message_placeholder || 'Your message...'}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-4 w-full rounded-xl border border-slate-300 bg-white/90 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
              />

              <button
                type="submit"
                disabled={sending}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-teal-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-teal-400 disabled:opacity-60 cursor-pointer"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>{sending ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          )}

          {/* "Let's Connect" Social Dock with Magnetic Hover */}
          <div data-reveal-lines className="mt-12 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p
              data-reveal-line
              className="font-mono text-xs tracking-widest text-slate-500 uppercase dark:text-slate-400"
            >
              Let&apos;s Connect
            </p>

            <div data-reveal-line className="flex flex-wrap items-center gap-4">
              {contact.linkedin_url && (
                <MagneticButton strength={0.4}>
                  <a
                    href={contact.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Connect on LinkedIn"
                    className="flex items-center justify-center rounded-full border border-slate-200/80 bg-white/75 p-4 text-2xl text-slate-700 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-teal-400/50 hover:text-teal-600 hover:shadow-[0_0_30px_rgba(20,184,166,0.4)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:text-[#00FFA3]"
                  >
                    <FaLinkedin className="h-6 w-6" aria-hidden="true" />
                  </a>
                </MagneticButton>
              )}

              {contact.github_url && (
                <MagneticButton strength={0.4}>
                  <a
                    href={contact.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="View on GitHub"
                    className="flex items-center justify-center rounded-full border border-slate-200/80 bg-white/75 p-4 text-2xl text-slate-700 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-teal-400/50 hover:text-teal-600 hover:shadow-[0_0_30px_rgba(20,184,166,0.4)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:text-[#00FFA3]"
                  >
                    <FaGithub className="h-6 w-6" aria-hidden="true" />
                  </a>
                </MagneticButton>
              )}

              {contact.extra_social_links.map((extra, idx) => (
                <a
                  key={`${extra.label}-${idx}`}
                  href={extra.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/75 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-teal-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:text-[#00FFA3]"
                >
                  <span>{extra.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
