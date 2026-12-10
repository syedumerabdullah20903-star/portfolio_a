export type AdminRole = 'super_admin' | 'editor';

export interface AdminUserPublic {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  avatar_url: string;
  last_login_at: string | null;
  created_at: string;
}

export interface AuthDiagnostics {
  databaseDriver: 'postgresql' | 'sqlite' | 'unavailable';
  persistentDatabase: boolean;
  isServerless: boolean;
  envAdminConfigured: boolean;
  envAdminMissingEmail: boolean;
  sessionSecretConfigured: boolean;
  configError: string | null;
}

export interface AuthMeResponse {
  authenticated: boolean;
  setupRequired: boolean;
  user: AdminUserPublic | null;
  diagnostics?: AuthDiagnostics;
}

export interface HeroSectionData {
  heading: string;
  subtitle: string;
  kicker: string;
  introduction: string;
  profile_image_url: string;
  primary_cta_text: string;
  primary_cta_href: string;
  secondary_cta_text: string;
  secondary_cta_href: string;
  linkedin_url: string;
  github_url: string;
  show_subtitle: boolean;
  show_introduction: boolean;
  show_profile_image: boolean;
  show_primary_cta: boolean;
  show_secondary_cta: boolean;
  show_social_links: boolean;
  show_scroll_indicator: boolean;
  is_visible: boolean;
  updated_at?: string;
}

export interface PersonalInfoItem {
  label: string;
  value: string;
}

export interface AboutStatItem {
  label: string;
  value: string;
}

export interface AboutSectionData {
  kicker: string;
  heading: string;
  description: string;
  profile_image_url: string;
  personal_info: PersonalInfoItem[];
  stats: AboutStatItem[];
  highlights: string[];
  is_visible: boolean;
  updated_at?: string;
}

export interface ProjectImageItem {
  id: string;
  url: string;
  caption: string;
  sort_order: number;
}

export type PublicationStatus = 'draft' | 'published';

export interface ProjectItem {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  full_description: string;
  cover_image_url: string;
  gallery_images: ProjectImageItem[];
  technologies: string[];
  github_url: string;
  live_url: string;
  category: string;
  featured: boolean;
  status: PublicationStatus;
  sort_order: number;
  seo_title: string;
  seo_description: string;
  seo_og_image: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  icon_url: string;
  proficiency: number | null;
  show_proficiency: boolean;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  job_title: string;
  employment_dates: string;
  is_current: boolean;
  responsibilities: string[];
  company_logo_url: string;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  dates: string;
  description: string;
  institution_logo_url: string;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  category: string;
  issuer: string;
  date_label: string;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  icon_url: string;
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface TestimonialItem {
  id: string;
  client_name: string;
  designation: string;
  testimonial_text: string;
  client_image_url: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ExtraSocialLink {
  label: string;
  url: string;
}

export interface ContactSettingsData {
  kicker: string;
  heading: string;
  description: string;
  email: string;
  phone: string;
  location: string;
  linkedin_url: string;
  github_url: string;
  extra_social_links: ExtraSocialLink[];
  show_contact_form: boolean;
  contact_form_heading: string;
  contact_form_email_label: string;
  contact_form_message_placeholder: string;
  is_visible: boolean;
  updated_at?: string;
}

export interface ResumeSettingsData {
  file_url: string;
  file_name: string;
  media_id: string | null;
  button_text: string;
  is_visible: boolean;
  updated_at?: string;
}

export interface NavigationLinkItem {
  id: string;
  label: string;
  href: string;
  is_visible: boolean;
  sort_order: number;
}

export interface SectionVisibilityMap {
  hero: boolean;
  about: boolean;
  visualizations: boolean;
  projects: boolean;
  experience: boolean;
  education: boolean;
  certifications: boolean;
  skills: boolean;
  services: boolean;
  testimonials: boolean;
  resume: boolean;
  contact: boolean;
}

export interface AnnouncementBannerData {
  enabled: boolean;
  text: string;
  link_text: string;
  link_url: string;
}

export interface GlobalSettingsData {
  website_title: string;
  website_description: string;
  logo_url: string;
  favicon_url: string;
  profile_name: string;
  profile_title: string;
  profile_location: string;
  social_urls: {
    linkedin: string;
    github: string;
    website: string;
    twitter: string;
  };
  navigation_links: NavigationLinkItem[];
  footer_text: string;
  copyright_text: string;
  seo_title: string;
  seo_description: string;
  og_image_url: string;
  canonical_url: string;
  default_project_image_url: string;
  default_avatar_url: string;
  section_visibility: SectionVisibilityMap;
  announcement_banner: AnnouncementBannerData;
  updated_at?: string;
}

export type MediaType = 'image' | 'video' | 'pdf';

export interface MediaItem {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  media_type: MediaType;
  storage_provider: 'database' | 'vercel_blob' | 'cloudinary';
  url: string;
  alt_text: string;
  created_at: string;
}

export interface ContentRevisionItem {
  id: string;
  entity_type: string;
  entity_id: string;
  action: 'create' | 'update' | 'delete' | 'publish' | 'unpublish' | 'settings';
  summary: string;
  actor_email: string;
  created_at: string;
}

export interface ContactSubmissionItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface PublicPortfolioPayload {
  hero: HeroSectionData;
  about: AboutSectionData;
  projects: ProjectItem[];
  skills: SkillItem[];
  experience: ExperienceItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  services: ServiceItem[];
  testimonials: TestimonialItem[];
  contact: ContactSettingsData;
  resume: ResumeSettingsData;
  settings: GlobalSettingsData;
}

export interface AdminOverviewStats {
  totalProjects: number;
  publishedProjects: number;
  draftProjects: number;
  totalSkills: number;
  totalExperience: number;
  totalEducation: number;
  totalCertifications: number;
  totalServices: number;
  totalTestimonials: number;
  totalMedia: number;
  unreadMessages: number;
  databaseDriver: 'postgresql' | 'sqlite';
  storageProvider: 'database' | 'vercel_blob' | 'cloudinary';
  recentRevisions: ContentRevisionItem[];
}
