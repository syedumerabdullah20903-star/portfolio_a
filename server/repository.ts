import type {
  AboutSectionData,
  AdminOverviewStats,
  CertificationItem,
  ContactSettingsData,
  ContactSubmissionItem,
  ContentRevisionItem,
  EducationItem,
  ExperienceItem,
  GlobalSettingsData,
  HeroSectionData,
  MediaItem,
  MediaType,
  ProjectItem,
  PublicPortfolioPayload,
  ResumeSettingsData,
  ServiceItem,
  SkillItem,
  TestimonialItem,
} from '../src/types/cms.ts';
import { dbAll, dbGet, dbRun, getDbDriver, newId, parseJsonSafe, toBool } from './db.ts';
import { getActiveStorageProvider } from './media.ts';

function mapHeroRow(row: Record<string, unknown>): HeroSectionData {
  return {
    heading: String(row.heading ?? ''),
    subtitle: String(row.subtitle ?? ''),
    kicker: String(row.kicker ?? ''),
    introduction: String(row.introduction ?? ''),
    profile_image_url: String(row.profile_image_url ?? ''),
    primary_cta_text: String(row.primary_cta_text ?? ''),
    primary_cta_href: String(row.primary_cta_href ?? ''),
    secondary_cta_text: String(row.secondary_cta_text ?? ''),
    secondary_cta_href: String(row.secondary_cta_href ?? ''),
    linkedin_url: String(row.linkedin_url ?? ''),
    github_url: String(row.github_url ?? ''),
    show_subtitle: toBool(row.show_subtitle),
    show_introduction: toBool(row.show_introduction),
    show_profile_image: toBool(row.show_profile_image),
    show_primary_cta: toBool(row.show_primary_cta),
    show_secondary_cta: toBool(row.show_secondary_cta),
    show_social_links: toBool(row.show_social_links),
    show_scroll_indicator: toBool(row.show_scroll_indicator),
    is_visible: toBool(row.is_visible),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapAboutRow(row: Record<string, unknown>): AboutSectionData {
  return {
    kicker: String(row.kicker ?? ''),
    heading: String(row.heading ?? ''),
    description: String(row.description ?? ''),
    profile_image_url: String(row.profile_image_url ?? ''),
    personal_info: parseJsonSafe(row.personal_info_json, []),
    stats: parseJsonSafe(row.stats_json, []),
    highlights: parseJsonSafe(row.highlights_json, []),
    is_visible: toBool(row.is_visible),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapProjectRow(row: Record<string, unknown>): ProjectItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    slug: String(row.slug ?? ''),
    short_description: String(row.short_description ?? ''),
    full_description: String(row.full_description ?? ''),
    cover_image_url: String(row.cover_image_url ?? ''),
    gallery_images: parseJsonSafe(row.gallery_images_json, []),
    technologies: parseJsonSafe(row.technologies_json, []),
    github_url: String(row.github_url ?? ''),
    live_url: String(row.live_url ?? ''),
    category: String(row.category ?? ''),
    featured: toBool(row.featured),
    status: row.status === 'published' ? 'published' : 'draft',
    sort_order: Number(row.sort_order ?? 0),
    seo_title: String(row.seo_title ?? ''),
    seo_description: String(row.seo_description ?? ''),
    seo_og_image: String(row.seo_og_image ?? ''),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
    published_at: row.published_at ? String(row.published_at) : null,
  };
}

function mapSkillRow(row: Record<string, unknown>): SkillItem {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    category: String(row.category ?? 'Core Skill'),
    icon_url: String(row.icon_url ?? ''),
    proficiency: row.proficiency === null || row.proficiency === undefined ? null : Number(row.proficiency),
    show_proficiency: toBool(row.show_proficiency),
    sort_order: Number(row.sort_order ?? 0),
    is_visible: toBool(row.is_visible),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapExperienceRow(row: Record<string, unknown>): ExperienceItem {
  return {
    id: String(row.id),
    company: String(row.company ?? ''),
    job_title: String(row.job_title ?? ''),
    employment_dates: String(row.employment_dates ?? ''),
    is_current: toBool(row.is_current),
    responsibilities: parseJsonSafe(row.responsibilities_json, []),
    company_logo_url: String(row.company_logo_url ?? ''),
    sort_order: Number(row.sort_order ?? 0),
    is_visible: toBool(row.is_visible),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapEducationRow(row: Record<string, unknown>): EducationItem {
  return {
    id: String(row.id),
    institution: String(row.institution ?? ''),
    degree: String(row.degree ?? ''),
    dates: String(row.dates ?? ''),
    description: String(row.description ?? ''),
    institution_logo_url: String(row.institution_logo_url ?? ''),
    sort_order: Number(row.sort_order ?? 0),
    is_visible: toBool(row.is_visible),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapCertificationRow(row: Record<string, unknown>): CertificationItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    category: String(row.category ?? ''),
    issuer: String(row.issuer ?? ''),
    date_label: String(row.date_label ?? ''),
    sort_order: Number(row.sort_order ?? 0),
    is_visible: toBool(row.is_visible),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapServiceRow(row: Record<string, unknown>): ServiceItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    icon_url: String(row.icon_url ?? ''),
    sort_order: Number(row.sort_order ?? 0),
    is_visible: toBool(row.is_visible),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapTestimonialRow(row: Record<string, unknown>): TestimonialItem {
  return {
    id: String(row.id),
    client_name: String(row.client_name ?? ''),
    designation: String(row.designation ?? ''),
    testimonial_text: String(row.testimonial_text ?? ''),
    client_image_url: String(row.client_image_url ?? ''),
    is_published: toBool(row.is_published),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapContactRow(row: Record<string, unknown>): ContactSettingsData {
  return {
    kicker: String(row.kicker ?? ''),
    heading: String(row.heading ?? ''),
    description: String(row.description ?? ''),
    email: String(row.email ?? ''),
    phone: String(row.phone ?? ''),
    location: String(row.location ?? ''),
    linkedin_url: String(row.linkedin_url ?? ''),
    github_url: String(row.github_url ?? ''),
    extra_social_links: parseJsonSafe(row.extra_social_links_json, []),
    show_contact_form: toBool(row.show_contact_form),
    contact_form_heading: String(row.contact_form_heading ?? ''),
    contact_form_email_label: String(row.contact_form_email_label ?? ''),
    contact_form_message_placeholder: String(row.contact_form_message_placeholder ?? ''),
    is_visible: toBool(row.is_visible),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapResumeRow(row: Record<string, unknown>): ResumeSettingsData {
  return {
    file_url: String(row.file_url ?? ''),
    file_name: String(row.file_name ?? ''),
    media_id: row.media_id ? String(row.media_id) : null,
    button_text: String(row.button_text ?? 'Download Resume'),
    is_visible: toBool(row.is_visible),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapGlobalSettingsRow(row: Record<string, unknown>): GlobalSettingsData {
  return {
    website_title: String(row.website_title ?? ''),
    website_description: String(row.website_description ?? ''),
    logo_url: String(row.logo_url ?? ''),
    favicon_url: String(row.favicon_url ?? ''),
    profile_name: String(row.profile_name ?? ''),
    profile_title: String(row.profile_title ?? ''),
    profile_location: String(row.profile_location ?? ''),
    social_urls: parseJsonSafe(row.social_urls_json, {
      linkedin: '',
      github: '',
      website: '',
      twitter: '',
    }),
    navigation_links: parseJsonSafe(row.navigation_links_json, []),
    footer_text: String(row.footer_text ?? ''),
    copyright_text: String(row.copyright_text ?? ''),
    seo_title: String(row.seo_title ?? ''),
    seo_description: String(row.seo_description ?? ''),
    og_image_url: String(row.og_image_url ?? ''),
    canonical_url: String(row.canonical_url ?? ''),
    default_project_image_url: String(row.default_project_image_url ?? ''),
    default_avatar_url: String(row.default_avatar_url ?? ''),
    section_visibility: parseJsonSafe(row.section_visibility_json, {
      hero: true,
      about: true,
      visualizations: true,
      projects: true,
      experience: true,
      education: true,
      certifications: true,
      skills: true,
      services: true,
      testimonials: true,
      resume: true,
      contact: true,
    }),
    announcement_banner: parseJsonSafe(row.announcement_banner_json, {
      enabled: false,
      text: '',
      link_text: '',
      link_url: '',
    }),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapMediaRow(row: Record<string, unknown>): MediaItem {
  return {
    id: String(row.id),
    filename: String(row.filename ?? ''),
    original_name: String(row.original_name ?? ''),
    mime_type: String(row.mime_type ?? ''),
    size_bytes: Number(row.size_bytes ?? 0),
    media_type: (row.media_type === 'video' || row.media_type === 'pdf'
      ? row.media_type
      : 'image') as MediaType,
    storage_provider: (row.storage_provider === 'vercel_blob' ||
    row.storage_provider === 'cloudinary'
      ? row.storage_provider
      : 'database') as MediaItem['storage_provider'],
    url: String(row.url ?? ''),
    alt_text: String(row.alt_text ?? ''),
    created_at: String(row.created_at ?? ''),
  };
}

export async function recordRevision(params: {
  entityType: string;
  entityId: string;
  action: ContentRevisionItem['action'];
  summary: string;
  snapshot?: unknown;
  actorEmail: string;
}): Promise<void> {
  await dbRun(
    `INSERT INTO content_revisions (id, entity_type, entity_id, action, summary, snapshot_json, actor_email, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      newId(),
      params.entityType,
      params.entityId,
      params.action,
      params.summary,
      JSON.stringify(params.snapshot ?? {}),
      params.actorEmail,
      new Date().toISOString(),
    ]
  );
}

export async function getHeroSection(): Promise<HeroSectionData> {
  const row = await dbGet(`SELECT * FROM hero_section WHERE id = 1`);
  return mapHeroRow(row ?? {});
}

export async function updateHeroSection(
  data: HeroSectionData,
  actorEmail: string
): Promise<HeroSectionData> {
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE hero_section SET
      heading = $1, subtitle = $2, kicker = $3, introduction = $4, profile_image_url = $5,
      primary_cta_text = $6, primary_cta_href = $7, secondary_cta_text = $8, secondary_cta_href = $9,
      linkedin_url = $10, github_url = $11, show_subtitle = $12, show_introduction = $13,
      show_profile_image = $14, show_primary_cta = $15, show_secondary_cta = $16,
      show_social_links = $17, show_scroll_indicator = $18, is_visible = $19, updated_at = $20
     WHERE id = 1`,
    [
      data.heading,
      data.subtitle,
      data.kicker,
      data.introduction,
      data.profile_image_url,
      data.primary_cta_text,
      data.primary_cta_href,
      data.secondary_cta_text,
      data.secondary_cta_href,
      data.linkedin_url,
      data.github_url,
      data.show_subtitle,
      data.show_introduction,
      data.show_profile_image,
      data.show_primary_cta,
      data.show_secondary_cta,
      data.show_social_links,
      data.show_scroll_indicator,
      data.is_visible,
      now,
    ]
  );
  await recordRevision({
    entityType: 'hero',
    entityId: '1',
    action: 'update',
    summary: `Updated Hero section ("${data.heading}")`,
    snapshot: data,
    actorEmail,
  });
  return getHeroSection();
}

export async function getAboutSection(): Promise<AboutSectionData> {
  const row = await dbGet(`SELECT * FROM about_section WHERE id = 1`);
  return mapAboutRow(row ?? {});
}

export async function updateAboutSection(
  data: AboutSectionData,
  actorEmail: string
): Promise<AboutSectionData> {
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE about_section SET
      kicker = $1, heading = $2, description = $3, profile_image_url = $4,
      personal_info_json = $5, stats_json = $6, highlights_json = $7, is_visible = $8, updated_at = $9
     WHERE id = 1`,
    [
      data.kicker,
      data.heading,
      data.description,
      data.profile_image_url,
      JSON.stringify(data.personal_info),
      JSON.stringify(data.stats),
      JSON.stringify(data.highlights),
      data.is_visible,
      now,
    ]
  );
  await recordRevision({
    entityType: 'about',
    entityId: '1',
    action: 'update',
    summary: `Updated About section ("${data.heading}")`,
    snapshot: data,
    actorEmail,
  });
  return getAboutSection();
}

export async function listProjects(onlyPublished = false): Promise<ProjectItem[]> {
  const sql = onlyPublished
    ? `SELECT * FROM projects WHERE status = 'published' ORDER BY featured DESC, sort_order ASC, created_at DESC`
    : `SELECT * FROM projects ORDER BY sort_order ASC, created_at DESC`;
  const rows = await dbAll(sql);
  return rows.map(mapProjectRow);
}

export async function getPublishedProjectBySlug(slug: string): Promise<ProjectItem | null> {
  const row = await dbGet(
    `SELECT * FROM projects WHERE slug = $1 AND status = 'published' LIMIT 1`,
    [slug]
  );
  return row ? mapProjectRow(row) : null;
}

export async function createProject(
  input: Omit<ProjectItem, 'id' | 'created_at' | 'updated_at' | 'published_at'>,
  actorEmail: string
): Promise<ProjectItem> {
  const existing = await dbGet(`SELECT id FROM projects WHERE slug = $1`, [input.slug]);
  if (existing) {
    throw new Error('SLUG_CONFLICT');
  }
  const id = newId();
  const now = new Date().toISOString();
  const publishedAt = input.status === 'published' ? now : null;
  await dbRun(
    `INSERT INTO projects (
      id, title, slug, short_description, full_description, cover_image_url,
      gallery_images_json, technologies_json, github_url, live_url, category,
      featured, status, sort_order, seo_title, seo_description, seo_og_image,
      created_at, updated_at, published_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9, $10, $11,
      $12, $13, $14, $15, $16, $17,
      $18, $19, $20
    )`,
    [
      id,
      input.title,
      input.slug,
      input.short_description,
      input.full_description,
      input.cover_image_url,
      JSON.stringify(input.gallery_images),
      JSON.stringify(input.technologies),
      input.github_url,
      input.live_url,
      input.category,
      input.featured,
      input.status,
      input.sort_order,
      input.seo_title,
      input.seo_description,
      input.seo_og_image,
      now,
      now,
      publishedAt,
    ]
  );
  await recordRevision({
    entityType: 'project',
    entityId: id,
    action: input.status === 'published' ? 'publish' : 'create',
    summary: `Created project "${input.title}" (${input.status})`,
    snapshot: input,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM projects WHERE id = $1`, [id]);
  return mapProjectRow(row!);
}

export async function updateProject(
  id: string,
  input: Omit<ProjectItem, 'id' | 'created_at' | 'updated_at' | 'published_at'>,
  actorEmail: string
): Promise<ProjectItem | null> {
  const current = await dbGet(`SELECT * FROM projects WHERE id = $1`, [id]);
  if (!current) return null;

  const conflict = await dbGet(`SELECT id FROM projects WHERE slug = $1 AND id != $2`, [
    input.slug,
    id,
  ]);
  if (conflict) {
    throw new Error('SLUG_CONFLICT');
  }

  const now = new Date().toISOString();
  const prevStatus = current.status;
  const publishedAt =
    input.status === 'published'
      ? current.published_at
        ? String(current.published_at)
        : now
      : null;

  await dbRun(
    `UPDATE projects SET
      title = $1, slug = $2, short_description = $3, full_description = $4, cover_image_url = $5,
      gallery_images_json = $6, technologies_json = $7, github_url = $8, live_url = $9, category = $10,
      featured = $11, status = $12, sort_order = $13, seo_title = $14, seo_description = $15,
      seo_og_image = $16, updated_at = $17, published_at = $18
     WHERE id = $19`,
    [
      input.title,
      input.slug,
      input.short_description,
      input.full_description,
      input.cover_image_url,
      JSON.stringify(input.gallery_images),
      JSON.stringify(input.technologies),
      input.github_url,
      input.live_url,
      input.category,
      input.featured,
      input.status,
      input.sort_order,
      input.seo_title,
      input.seo_description,
      input.seo_og_image,
      now,
      publishedAt,
      id,
    ]
  );

  const action =
    prevStatus !== input.status
      ? input.status === 'published'
        ? 'publish'
        : 'unpublish'
      : 'update';
  await recordRevision({
    entityType: 'project',
    entityId: id,
    action,
    summary: `${action === 'publish' ? 'Published' : action === 'unpublish' ? 'Unpublished' : 'Updated'} project "${input.title}"`,
    snapshot: input,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM projects WHERE id = $1`, [id]);
  return row ? mapProjectRow(row) : null;
}

export async function deleteProject(id: string, actorEmail: string): Promise<boolean> {
  const current = await dbGet(`SELECT title FROM projects WHERE id = $1`, [id]);
  if (!current) return false;
  await dbRun(`DELETE FROM projects WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'project',
    entityId: id,
    action: 'delete',
    summary: `Deleted project "${String(current.title)}"`,
    actorEmail,
  });
  return true;
}

export async function reorderTable(
  table: 'projects' | 'skills' | 'experiences' | 'education_items' | 'certifications' | 'services' | 'testimonials',
  ids: string[],
  actorEmail: string
): Promise<void> {
  for (let i = 0; i < ids.length; i += 1) {
    await dbRun(`UPDATE ${table} SET sort_order = $1 WHERE id = $2`, [i, ids[i]]);
  }
  await recordRevision({
    entityType: table,
    entityId: 'batch',
    action: 'update',
    summary: `Reordered ${ids.length} items in ${table}`,
    actorEmail,
  });
}

export async function listSkills(onlyVisible = false): Promise<SkillItem[]> {
  const sql = onlyVisible
    ? `SELECT * FROM skills WHERE is_visible = true ORDER BY sort_order ASC, created_at ASC`
    : `SELECT * FROM skills ORDER BY sort_order ASC, created_at ASC`;
  const rows = await dbAll(sql);
  return rows.map(mapSkillRow);
}

export async function createSkill(
  input: Omit<SkillItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<SkillItem> {
  const id = newId();
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO skills (id, name, category, icon_url, proficiency, show_proficiency, sort_order, is_visible, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      id,
      input.name,
      input.category,
      input.icon_url,
      input.proficiency,
      input.show_proficiency,
      input.sort_order,
      input.is_visible,
      now,
      now,
    ]
  );
  await recordRevision({
    entityType: 'skill',
    entityId: id,
    action: 'create',
    summary: `Added skill "${input.name}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM skills WHERE id = $1`, [id]);
  return mapSkillRow(row!);
}

export async function updateSkill(
  id: string,
  input: Omit<SkillItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<SkillItem | null> {
  const existing = await dbGet(`SELECT id FROM skills WHERE id = $1`, [id]);
  if (!existing) return null;
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE skills SET name = $1, category = $2, icon_url = $3, proficiency = $4, show_proficiency = $5,
      sort_order = $6, is_visible = $7, updated_at = $8 WHERE id = $9`,
    [
      input.name,
      input.category,
      input.icon_url,
      input.proficiency,
      input.show_proficiency,
      input.sort_order,
      input.is_visible,
      now,
      id,
    ]
  );
  await recordRevision({
    entityType: 'skill',
    entityId: id,
    action: 'update',
    summary: `Updated skill "${input.name}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM skills WHERE id = $1`, [id]);
  return row ? mapSkillRow(row) : null;
}

export async function deleteSkill(id: string, actorEmail: string): Promise<boolean> {
  const existing = await dbGet(`SELECT name FROM skills WHERE id = $1`, [id]);
  if (!existing) return false;
  await dbRun(`DELETE FROM skills WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'skill',
    entityId: id,
    action: 'delete',
    summary: `Deleted skill "${String(existing.name)}"`,
    actorEmail,
  });
  return true;
}

export async function listExperiences(onlyVisible = false): Promise<ExperienceItem[]> {
  const sql = onlyVisible
    ? `SELECT * FROM experiences WHERE is_visible = true ORDER BY sort_order ASC, created_at DESC`
    : `SELECT * FROM experiences ORDER BY sort_order ASC, created_at DESC`;
  const rows = await dbAll(sql);
  return rows.map(mapExperienceRow);
}

export async function createExperience(
  input: Omit<ExperienceItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<ExperienceItem> {
  const id = newId();
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO experiences (id, company, job_title, employment_dates, is_current, responsibilities_json, company_logo_url, sort_order, is_visible, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      id,
      input.company,
      input.job_title,
      input.employment_dates,
      input.is_current,
      JSON.stringify(input.responsibilities),
      input.company_logo_url,
      input.sort_order,
      input.is_visible,
      now,
      now,
    ]
  );
  await recordRevision({
    entityType: 'experience',
    entityId: id,
    action: 'create',
    summary: `Added experience "${input.job_title} at ${input.company}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM experiences WHERE id = $1`, [id]);
  return mapExperienceRow(row!);
}

export async function updateExperience(
  id: string,
  input: Omit<ExperienceItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<ExperienceItem | null> {
  const existing = await dbGet(`SELECT id FROM experiences WHERE id = $1`, [id]);
  if (!existing) return null;
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE experiences SET company = $1, job_title = $2, employment_dates = $3, is_current = $4,
      responsibilities_json = $5, company_logo_url = $6, sort_order = $7, is_visible = $8, updated_at = $9
     WHERE id = $10`,
    [
      input.company,
      input.job_title,
      input.employment_dates,
      input.is_current,
      JSON.stringify(input.responsibilities),
      input.company_logo_url,
      input.sort_order,
      input.is_visible,
      now,
      id,
    ]
  );
  await recordRevision({
    entityType: 'experience',
    entityId: id,
    action: 'update',
    summary: `Updated experience "${input.job_title} at ${input.company}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM experiences WHERE id = $1`, [id]);
  return row ? mapExperienceRow(row) : null;
}

export async function deleteExperience(id: string, actorEmail: string): Promise<boolean> {
  const existing = await dbGet(`SELECT company, job_title FROM experiences WHERE id = $1`, [id]);
  if (!existing) return false;
  await dbRun(`DELETE FROM experiences WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'experience',
    entityId: id,
    action: 'delete',
    summary: `Deleted experience "${String(existing.job_title)} at ${String(existing.company)}"`,
    actorEmail,
  });
  return true;
}

export async function listEducation(onlyVisible = false): Promise<EducationItem[]> {
  const sql = onlyVisible
    ? `SELECT * FROM education_items WHERE is_visible = true ORDER BY sort_order ASC, created_at DESC`
    : `SELECT * FROM education_items ORDER BY sort_order ASC, created_at DESC`;
  const rows = await dbAll(sql);
  return rows.map(mapEducationRow);
}

export async function createEducation(
  input: Omit<EducationItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<EducationItem> {
  const id = newId();
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO education_items (id, institution, degree, dates, description, institution_logo_url, sort_order, is_visible, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      id,
      input.institution,
      input.degree,
      input.dates,
      input.description,
      input.institution_logo_url,
      input.sort_order,
      input.is_visible,
      now,
      now,
    ]
  );
  await recordRevision({
    entityType: 'education',
    entityId: id,
    action: 'create',
    summary: `Added education "${input.degree} — ${input.institution}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM education_items WHERE id = $1`, [id]);
  return mapEducationRow(row!);
}

export async function updateEducation(
  id: string,
  input: Omit<EducationItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<EducationItem | null> {
  const existing = await dbGet(`SELECT id FROM education_items WHERE id = $1`, [id]);
  if (!existing) return null;
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE education_items SET institution = $1, degree = $2, dates = $3, description = $4,
      institution_logo_url = $5, sort_order = $6, is_visible = $7, updated_at = $8 WHERE id = $9`,
    [
      input.institution,
      input.degree,
      input.dates,
      input.description,
      input.institution_logo_url,
      input.sort_order,
      input.is_visible,
      now,
      id,
    ]
  );
  await recordRevision({
    entityType: 'education',
    entityId: id,
    action: 'update',
    summary: `Updated education "${input.degree}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM education_items WHERE id = $1`, [id]);
  return row ? mapEducationRow(row) : null;
}

export async function deleteEducation(id: string, actorEmail: string): Promise<boolean> {
  const existing = await dbGet(`SELECT degree FROM education_items WHERE id = $1`, [id]);
  if (!existing) return false;
  await dbRun(`DELETE FROM education_items WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'education',
    entityId: id,
    action: 'delete',
    summary: `Deleted education "${String(existing.degree)}"`,
    actorEmail,
  });
  return true;
}

export async function listCertifications(onlyVisible = false): Promise<CertificationItem[]> {
  const sql = onlyVisible
    ? `SELECT * FROM certifications WHERE is_visible = true ORDER BY sort_order ASC, created_at ASC`
    : `SELECT * FROM certifications ORDER BY sort_order ASC, created_at ASC`;
  const rows = await dbAll(sql);
  return rows.map(mapCertificationRow);
}

export async function createCertification(
  input: Omit<CertificationItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<CertificationItem> {
  const id = newId();
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO certifications (id, title, category, issuer, date_label, sort_order, is_visible, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, input.title, input.category, input.issuer, input.date_label, input.sort_order, input.is_visible, now, now]
  );
  await recordRevision({
    entityType: 'certification',
    entityId: id,
    action: 'create',
    summary: `Added certification "${input.title}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM certifications WHERE id = $1`, [id]);
  return mapCertificationRow(row!);
}

export async function updateCertification(
  id: string,
  input: Omit<CertificationItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<CertificationItem | null> {
  const existing = await dbGet(`SELECT id FROM certifications WHERE id = $1`, [id]);
  if (!existing) return null;
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE certifications SET title = $1, category = $2, issuer = $3, date_label = $4,
      sort_order = $5, is_visible = $6, updated_at = $7 WHERE id = $8`,
    [input.title, input.category, input.issuer, input.date_label, input.sort_order, input.is_visible, now, id]
  );
  await recordRevision({
    entityType: 'certification',
    entityId: id,
    action: 'update',
    summary: `Updated certification "${input.title}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM certifications WHERE id = $1`, [id]);
  return row ? mapCertificationRow(row) : null;
}

export async function deleteCertification(id: string, actorEmail: string): Promise<boolean> {
  const existing = await dbGet(`SELECT title FROM certifications WHERE id = $1`, [id]);
  if (!existing) return false;
  await dbRun(`DELETE FROM certifications WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'certification',
    entityId: id,
    action: 'delete',
    summary: `Deleted certification "${String(existing.title)}"`,
    actorEmail,
  });
  return true;
}

export async function listServices(onlyVisible = false): Promise<ServiceItem[]> {
  const sql = onlyVisible
    ? `SELECT * FROM services WHERE is_visible = true ORDER BY sort_order ASC, created_at ASC`
    : `SELECT * FROM services ORDER BY sort_order ASC, created_at ASC`;
  const rows = await dbAll(sql);
  return rows.map(mapServiceRow);
}

export async function createService(
  input: Omit<ServiceItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<ServiceItem> {
  const id = newId();
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO services (id, title, description, icon_url, sort_order, is_visible, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, input.title, input.description, input.icon_url, input.sort_order, input.is_visible, now, now]
  );
  await recordRevision({
    entityType: 'service',
    entityId: id,
    action: 'create',
    summary: `Added service "${input.title}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM services WHERE id = $1`, [id]);
  return mapServiceRow(row!);
}

export async function updateService(
  id: string,
  input: Omit<ServiceItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<ServiceItem | null> {
  const existing = await dbGet(`SELECT id FROM services WHERE id = $1`, [id]);
  if (!existing) return null;
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE services SET title = $1, description = $2, icon_url = $3, sort_order = $4, is_visible = $5, updated_at = $6 WHERE id = $7`,
    [input.title, input.description, input.icon_url, input.sort_order, input.is_visible, now, id]
  );
  await recordRevision({
    entityType: 'service',
    entityId: id,
    action: 'update',
    summary: `Updated service "${input.title}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM services WHERE id = $1`, [id]);
  return row ? mapServiceRow(row) : null;
}

export async function deleteService(id: string, actorEmail: string): Promise<boolean> {
  const existing = await dbGet(`SELECT title FROM services WHERE id = $1`, [id]);
  if (!existing) return false;
  await dbRun(`DELETE FROM services WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'service',
    entityId: id,
    action: 'delete',
    summary: `Deleted service "${String(existing.title)}"`,
    actorEmail,
  });
  return true;
}

export async function listTestimonials(onlyPublished = false): Promise<TestimonialItem[]> {
  const sql = onlyPublished
    ? `SELECT * FROM testimonials WHERE is_published = true ORDER BY sort_order ASC, created_at DESC`
    : `SELECT * FROM testimonials ORDER BY sort_order ASC, created_at DESC`;
  const rows = await dbAll(sql);
  return rows.map(mapTestimonialRow);
}

export async function createTestimonial(
  input: Omit<TestimonialItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<TestimonialItem> {
  const id = newId();
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO testimonials (id, client_name, designation, testimonial_text, client_image_url, is_published, sort_order, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      input.client_name,
      input.designation,
      input.testimonial_text,
      input.client_image_url,
      input.is_published,
      input.sort_order,
      now,
      now,
    ]
  );
  await recordRevision({
    entityType: 'testimonial',
    entityId: id,
    action: input.is_published ? 'publish' : 'create',
    summary: `Added testimonial from "${input.client_name}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM testimonials WHERE id = $1`, [id]);
  return mapTestimonialRow(row!);
}

export async function updateTestimonial(
  id: string,
  input: Omit<TestimonialItem, 'id' | 'created_at' | 'updated_at'>,
  actorEmail: string
): Promise<TestimonialItem | null> {
  const existing = await dbGet(`SELECT id FROM testimonials WHERE id = $1`, [id]);
  if (!existing) return null;
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE testimonials SET client_name = $1, designation = $2, testimonial_text = $3, client_image_url = $4,
      is_published = $5, sort_order = $6, updated_at = $7 WHERE id = $8`,
    [
      input.client_name,
      input.designation,
      input.testimonial_text,
      input.client_image_url,
      input.is_published,
      input.sort_order,
      now,
      id,
    ]
  );
  await recordRevision({
    entityType: 'testimonial',
    entityId: id,
    action: 'update',
    summary: `Updated testimonial from "${input.client_name}"`,
    actorEmail,
  });
  const row = await dbGet(`SELECT * FROM testimonials WHERE id = $1`, [id]);
  return row ? mapTestimonialRow(row) : null;
}

export async function deleteTestimonial(id: string, actorEmail: string): Promise<boolean> {
  const existing = await dbGet(`SELECT client_name FROM testimonials WHERE id = $1`, [id]);
  if (!existing) return false;
  await dbRun(`DELETE FROM testimonials WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'testimonial',
    entityId: id,
    action: 'delete',
    summary: `Deleted testimonial from "${String(existing.client_name)}"`,
    actorEmail,
  });
  return true;
}

export async function getContactSettings(): Promise<ContactSettingsData> {
  const row = await dbGet(`SELECT * FROM contact_settings WHERE id = 1`);
  return mapContactRow(row ?? {});
}

export async function updateContactSettings(
  data: ContactSettingsData,
  actorEmail: string
): Promise<ContactSettingsData> {
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE contact_settings SET
      kicker = $1, heading = $2, description = $3, email = $4, phone = $5, location = $6,
      linkedin_url = $7, github_url = $8, extra_social_links_json = $9, show_contact_form = $10,
      contact_form_heading = $11, contact_form_email_label = $12,
      contact_form_message_placeholder = $13, is_visible = $14, updated_at = $15
     WHERE id = 1`,
    [
      data.kicker,
      data.heading,
      data.description,
      data.email,
      data.phone,
      data.location,
      data.linkedin_url,
      data.github_url,
      JSON.stringify(data.extra_social_links),
      data.show_contact_form,
      data.contact_form_heading,
      data.contact_form_email_label,
      data.contact_form_message_placeholder,
      data.is_visible,
      now,
    ]
  );
  await recordRevision({
    entityType: 'contact',
    entityId: '1',
    action: 'update',
    summary: 'Updated Contact section settings',
    actorEmail,
  });
  return getContactSettings();
}

export async function createContactSubmission(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<ContactSubmissionItem> {
  const id = newId();
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO contact_submissions (id, name, email, subject, message, is_read, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, input.name, input.email, input.subject, input.message, false, now]
  );
  return {
    id,
    name: input.name,
    email: input.email,
    subject: input.subject,
    message: input.message,
    is_read: false,
    created_at: now,
  };
}

export async function listContactSubmissions(): Promise<ContactSubmissionItem[]> {
  const rows = await dbAll(`SELECT * FROM contact_submissions ORDER BY created_at DESC LIMIT 200`);
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name ?? ''),
    email: String(r.email ?? ''),
    subject: String(r.subject ?? ''),
    message: String(r.message ?? ''),
    is_read: toBool(r.is_read),
    created_at: String(r.created_at ?? ''),
  }));
}

export async function markContactSubmissionRead(id: string, isRead: boolean): Promise<void> {
  await dbRun(`UPDATE contact_submissions SET is_read = $1 WHERE id = $2`, [isRead, id]);
}

export async function deleteContactSubmission(id: string): Promise<void> {
  await dbRun(`DELETE FROM contact_submissions WHERE id = $1`, [id]);
}

export async function getResumeSettings(): Promise<ResumeSettingsData> {
  const row = await dbGet(`SELECT * FROM resume_settings WHERE id = 1`);
  return mapResumeRow(row ?? {});
}

export async function updateResumeSettings(
  data: ResumeSettingsData,
  actorEmail: string
): Promise<ResumeSettingsData> {
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE resume_settings SET file_url = $1, file_name = $2, media_id = $3, button_text = $4, is_visible = $5, updated_at = $6 WHERE id = 1`,
    [data.file_url, data.file_name, data.media_id, data.button_text, data.is_visible, now]
  );
  await recordRevision({
    entityType: 'resume',
    entityId: '1',
    action: 'update',
    summary: data.file_url ? `Updated resume (${data.file_name || 'PDF'})` : 'Cleared resume settings',
    actorEmail,
  });
  return getResumeSettings();
}

export async function getGlobalSettings(): Promise<GlobalSettingsData> {
  const row = await dbGet(`SELECT * FROM global_settings WHERE id = 1`);
  return mapGlobalSettingsRow(row ?? {});
}

export async function updateGlobalSettings(
  data: GlobalSettingsData,
  actorEmail: string
): Promise<GlobalSettingsData> {
  const now = new Date().toISOString();
  await dbRun(
    `UPDATE global_settings SET
      website_title = $1, website_description = $2, logo_url = $3, favicon_url = $4,
      profile_name = $5, profile_title = $6, profile_location = $7,
      social_urls_json = $8, navigation_links_json = $9, footer_text = $10, copyright_text = $11,
      seo_title = $12, seo_description = $13, og_image_url = $14, canonical_url = $15,
      default_project_image_url = $16, default_avatar_url = $17,
      section_visibility_json = $18, announcement_banner_json = $19, updated_at = $20
     WHERE id = 1`,
    [
      data.website_title,
      data.website_description,
      data.logo_url,
      data.favicon_url,
      data.profile_name,
      data.profile_title,
      data.profile_location,
      JSON.stringify(data.social_urls),
      JSON.stringify(data.navigation_links),
      data.footer_text,
      data.copyright_text,
      data.seo_title,
      data.seo_description,
      data.og_image_url,
      data.canonical_url,
      data.default_project_image_url,
      data.default_avatar_url,
      JSON.stringify(data.section_visibility),
      JSON.stringify(data.announcement_banner),
      now,
    ]
  );
  await recordRevision({
    entityType: 'global_settings',
    entityId: '1',
    action: 'settings',
    summary: 'Updated Global & SEO website settings',
    actorEmail,
  });
  return getGlobalSettings();
}

export async function listMediaItems(): Promise<MediaItem[]> {
  const rows = await dbAll(`SELECT * FROM media_items ORDER BY created_at DESC LIMIT 250`);
  return rows.map(mapMediaRow);
}

export async function createMediaRecord(params: {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  mediaType: MediaType;
  storageProvider: MediaItem['storage_provider'];
  url: string;
  altText: string;
  dataBase64: string | null;
  actorEmail: string;
}): Promise<MediaItem> {
  const now = new Date().toISOString();
  await dbRun(
    `INSERT INTO media_items (id, filename, original_name, mime_type, size_bytes, media_type, storage_provider, url, alt_text, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      params.id,
      params.filename,
      params.originalName,
      params.mimeType,
      params.sizeBytes,
      params.mediaType,
      params.storageProvider,
      params.url,
      params.altText,
      now,
    ]
  );
  if (params.dataBase64 !== null) {
    await dbRun(
      `INSERT INTO media_blobs (media_id, data_base64) VALUES ($1, $2)`,
      [params.id, params.dataBase64]
    );
  }
  await recordRevision({
    entityType: 'media',
    entityId: params.id,
    action: 'create',
    summary: `Uploaded ${params.mediaType} "${params.originalName}"`,
    actorEmail: params.actorEmail,
  });
  const row = await dbGet(`SELECT * FROM media_items WHERE id = $1`, [params.id]);
  return mapMediaRow(row!);
}

export async function getMediaById(id: string): Promise<MediaItem | null> {
  const row = await dbGet(`SELECT * FROM media_items WHERE id = $1`, [id]);
  return row ? mapMediaRow(row) : null;
}

export async function getMediaBlob(id: string): Promise<{ mimeType: string; filename: string; dataBase64: string } | null> {
  const row = await dbGet<{ mime_type: string; filename: string; data_base64: string }>(
    `SELECT m.mime_type, m.filename, b.data_base64
     FROM media_items m
     INNER JOIN media_blobs b ON b.media_id = m.id
     WHERE m.id = $1`,
    [id]
  );
  if (!row) return null;
  return {
    mimeType: row.mime_type,
    filename: row.filename,
    dataBase64: row.data_base64,
  };
}

export async function deleteMediaRecord(id: string, actorEmail: string): Promise<MediaItem | null> {
  const item = await getMediaById(id);
  if (!item) return null;
  await dbRun(`DELETE FROM media_blobs WHERE media_id = $1`, [id]);
  await dbRun(`DELETE FROM media_items WHERE id = $1`, [id]);
  await recordRevision({
    entityType: 'media',
    entityId: id,
    action: 'delete',
    summary: `Deleted media "${item.original_name}"`,
    actorEmail,
  });
  return item;
}

export async function listRevisions(limit = 20): Promise<ContentRevisionItem[]> {
  const rows = await dbAll(
    `SELECT id, entity_type, entity_id, action, summary, actor_email, created_at
     FROM content_revisions ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows.map((r) => ({
    id: String(r.id),
    entity_type: String(r.entity_type ?? ''),
    entity_id: String(r.entity_id ?? ''),
    action: (r.action ?? 'update') as ContentRevisionItem['action'],
    summary: String(r.summary ?? ''),
    actor_email: String(r.actor_email ?? ''),
    created_at: String(r.created_at ?? ''),
  }));
}

export async function getPublicPortfolio(): Promise<PublicPortfolioPayload> {
  const [
    hero,
    about,
    projects,
    skills,
    experience,
    education,
    certifications,
    services,
    testimonials,
    contact,
    resume,
    settings,
  ] = await Promise.all([
    getHeroSection(),
    getAboutSection(),
    listProjects(true), // Strictly published only
    listSkills(true),
    listExperiences(true),
    listEducation(true),
    listCertifications(true),
    listServices(true),
    listTestimonials(true), // Strictly published only
    getContactSettings(),
    getResumeSettings(),
    getGlobalSettings(),
  ]);

  return {
    hero,
    about,
    projects,
    skills,
    experience,
    education,
    certifications,
    services,
    testimonials,
    contact,
    resume,
    settings,
  };
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const [
    projects,
    skills,
    experience,
    education,
    certifications,
    services,
    testimonials,
    media,
    submissions,
    revisions,
  ] = await Promise.all([
    listProjects(false),
    listSkills(false),
    listExperiences(false),
    listEducation(false),
    listCertifications(false),
    listServices(false),
    listTestimonials(false),
    listMediaItems(),
    listContactSubmissions(),
    listRevisions(12),
  ]);

  return {
    totalProjects: projects.length,
    publishedProjects: projects.filter((p) => p.status === 'published').length,
    draftProjects: projects.filter((p) => p.status === 'draft').length,
    totalSkills: skills.length,
    totalExperience: experience.length,
    totalEducation: education.length,
    totalCertifications: certifications.length,
    totalServices: services.length,
    totalTestimonials: testimonials.length,
    totalMedia: media.length,
    unreadMessages: submissions.filter((s) => !s.is_read).length,
    databaseDriver: getDbDriver(),
    storageProvider: getActiveStorageProvider(),
    recentRevisions: revisions,
  };
}
