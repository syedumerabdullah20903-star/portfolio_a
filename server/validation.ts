import { z } from 'zod';

/**
 * Validates URLs safely to block javascript:, data:, vbscript:, or other unsafe schemes.
 * Allows empty strings (optional fields), relative paths starting with '/', anchor links '#...',
 * mailto:, tel:, and http(s): URLs.
 */
export function isSafeUrl(val: string, allowRelative = true): boolean {
  const trimmed = val.trim();
  if (trimmed === '') return true;
  if (allowRelative && (trimmed.startsWith('/') || trimmed.startsWith('#'))) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:';
  } catch {
    return false;
  }
}

export const safeUrlSchema = (maxLen = 600) =>
  z
    .string()
    .trim()
    .max(maxLen)
    .refine((v) => isSafeUrl(v, true), {
      message: 'URL must start with https://, http://, /, or #',
    });

export const slugSchema = z
  .string()
  .trim()
  .min(1, 'Slug is required')
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase alphanumeric with hyphens');

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email required').max(180),
  password: z.string().min(1, 'Password is required').max(200),
});

export const setupAdminSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email required').max(180),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .max(200),
});

export const heroUpdateSchema = z.object({
  heading: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(240),
  kicker: z.string().trim().max(240),
  introduction: z.string().trim().max(2000),
  profile_image_url: safeUrlSchema(),
  primary_cta_text: z.string().trim().min(1).max(80),
  primary_cta_href: safeUrlSchema(240),
  secondary_cta_text: z.string().trim().min(1).max(80),
  secondary_cta_href: safeUrlSchema(240),
  linkedin_url: safeUrlSchema(),
  github_url: safeUrlSchema(),
  show_subtitle: z.boolean(),
  show_introduction: z.boolean(),
  show_profile_image: z.boolean(),
  show_primary_cta: z.boolean(),
  show_secondary_cta: z.boolean(),
  show_social_links: z.boolean(),
  show_scroll_indicator: z.boolean(),
  is_visible: z.boolean(),
});

export const aboutUpdateSchema = z.object({
  kicker: z.string().trim().max(120),
  heading: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(4000),
  profile_image_url: safeUrlSchema(),
  personal_info: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(240),
      })
    )
    .max(20),
  stats: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(80),
        value: z.string().trim().min(1).max(80),
      })
    )
    .max(12),
  highlights: z.array(z.string().trim().min(1).max(240)).max(20),
  is_visible: z.boolean(),
});

export const projectSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(180),
  slug: slugSchema,
  short_description: z.string().trim().min(1, 'Short description is required').max(500),
  full_description: z.string().trim().max(12000),
  cover_image_url: safeUrlSchema(),
  gallery_images: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        url: safeUrlSchema(),
        caption: z.string().trim().max(240),
        sort_order: z.number().int().min(0).max(1000),
      })
    )
    .max(24),
  technologies: z.array(z.string().trim().min(1).max(60)).max(30),
  github_url: safeUrlSchema(),
  live_url: safeUrlSchema(),
  category: z.string().trim().min(1).max(100),
  featured: z.boolean(),
  status: z.enum(['draft', 'published']),
  sort_order: z.number().int().min(0).max(10000),
  seo_title: z.string().trim().max(180),
  seo_description: z.string().trim().max(320),
  seo_og_image: safeUrlSchema(),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1, 'Skill name is required').max(120),
  category: z.string().trim().min(1).max(80),
  icon_url: safeUrlSchema(),
  proficiency: z.number().int().min(0).max(100).nullable(),
  show_proficiency: z.boolean(),
  sort_order: z.number().int().min(0).max(10000),
  is_visible: z.boolean(),
});

export const experienceSchema = z.object({
  company: z.string().trim().min(1, 'Company is required').max(180),
  job_title: z.string().trim().min(1, 'Job title is required').max(180),
  employment_dates: z.string().trim().max(120),
  is_current: z.boolean(),
  responsibilities: z.array(z.string().trim().min(1).max(400)).max(20),
  company_logo_url: safeUrlSchema(),
  sort_order: z.number().int().min(0).max(10000),
  is_visible: z.boolean(),
});

export const educationSchema = z.object({
  institution: z.string().trim().min(1, 'Institution is required').max(180),
  degree: z.string().trim().min(1, 'Degree is required').max(180),
  dates: z.string().trim().max(120),
  description: z.string().trim().max(2000),
  institution_logo_url: safeUrlSchema(),
  sort_order: z.number().int().min(0).max(10000),
  is_visible: z.boolean(),
});

export const certificationSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(180),
  category: z.string().trim().min(1).max(120),
  issuer: z.string().trim().max(160),
  date_label: z.string().trim().max(80),
  sort_order: z.number().int().min(0).max(10000),
  is_visible: z.boolean(),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().trim().max(2000),
  icon_url: safeUrlSchema(),
  sort_order: z.number().int().min(0).max(10000),
  is_visible: z.boolean(),
});

export const testimonialSchema = z.object({
  client_name: z.string().trim().min(1, 'Client name is required').max(140),
  designation: z.string().trim().max(160),
  testimonial_text: z.string().trim().min(1, 'Testimonial text is required').max(2000),
  client_image_url: safeUrlSchema(),
  is_published: z.boolean(),
  sort_order: z.number().int().min(0).max(10000),
});

export const contactSettingsSchema = z.object({
  kicker: z.string().trim().max(100),
  heading: z.string().trim().min(1).max(140),
  description: z.string().trim().max(1000),
  email: z.string().trim().email('Valid email required').max(180),
  phone: z.string().trim().max(60),
  location: z.string().trim().max(140),
  linkedin_url: safeUrlSchema(),
  github_url: safeUrlSchema(),
  extra_social_links: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        url: safeUrlSchema(),
      })
    )
    .max(10),
  show_contact_form: z.boolean(),
  contact_form_heading: z.string().trim().max(120),
  contact_form_email_label: z.string().trim().max(80),
  contact_form_message_placeholder: z.string().trim().max(240),
  is_visible: z.boolean(),
});

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email required').max(180),
  subject: z.string().trim().max(180).optional().default(''),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(3000),
});

export const resumeSettingsSchema = z.object({
  file_url: safeUrlSchema(),
  file_name: z.string().trim().max(240),
  media_id: z.string().trim().max(120).nullable(),
  button_text: z.string().trim().min(1).max(80),
  is_visible: z.boolean(),
});

export const globalSettingsSchema = z.object({
  website_title: z.string().trim().min(1).max(180),
  website_description: z.string().trim().max(500),
  logo_url: safeUrlSchema(),
  favicon_url: safeUrlSchema(),
  profile_name: z.string().trim().min(1).max(120),
  profile_title: z.string().trim().max(200),
  profile_location: z.string().trim().max(140),
  social_urls: z.object({
    linkedin: safeUrlSchema(),
    github: safeUrlSchema(),
    website: safeUrlSchema(),
    twitter: safeUrlSchema(),
  }),
  navigation_links: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(60),
        href: safeUrlSchema(200),
        is_visible: z.boolean(),
        sort_order: z.number().int().min(0).max(100),
      })
    )
    .max(15),
  footer_text: z.string().trim().max(300),
  copyright_text: z.string().trim().max(180),
  seo_title: z.string().trim().max(180),
  seo_description: z.string().trim().max(320),
  og_image_url: safeUrlSchema(),
  canonical_url: safeUrlSchema(),
  default_project_image_url: safeUrlSchema(),
  default_avatar_url: safeUrlSchema(),
  section_visibility: z.object({
    hero: z.boolean(),
    about: z.boolean(),
    visualizations: z.boolean(),
    projects: z.boolean(),
    experience: z.boolean(),
    education: z.boolean(),
    certifications: z.boolean(),
    skills: z.boolean(),
    services: z.boolean(),
    testimonials: z.boolean(),
    resume: z.boolean(),
    contact: z.boolean(),
  }),
  announcement_banner: z.object({
    enabled: z.boolean(),
    text: z.string().trim().max(240),
    link_text: z.string().trim().max(60),
    link_url: safeUrlSchema(),
  }),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  avatar_url: safeUrlSchema(),
  current_password: z.string().max(200).optional(),
  new_password: z.string().min(10).max(200).optional(),
});

export const reorderSchema = z.object({
  ids: z.array(z.string().trim().min(1).max(100)).min(1).max(500),
});
