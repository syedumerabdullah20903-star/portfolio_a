import {
  AREAS_OF_INTEREST,
  CERTIFICATIONS,
  EXPERIENCE,
  PROFILE,
  SKILLS,
} from '../src/data/portfolio.ts';
import { dbAllRaw, dbRunRaw, newId } from './db.ts';

const DEFAULT_PORTRAIT = '/assets/aistudio/WhatsApp_Image_2026-12-01_at_5.28.35_PM_c3269dc9.jpeg';

export async function seedDatabaseIfNeeded(): Promise<void> {
  const now = new Date().toISOString();

  // Seed Hero Section (singleton id = 1)
  const existingHero = await dbAllRaw(`SELECT id FROM hero_section WHERE id = 1`);
  if (existingHero.length === 0) {
    await dbRunRaw(
      `INSERT INTO hero_section (
        id, heading, subtitle, kicker, introduction, profile_image_url,
        primary_cta_text, primary_cta_href, secondary_cta_text, secondary_cta_href,
        linkedin_url, github_url, show_subtitle, show_introduction, show_profile_image,
        show_primary_cta, show_secondary_cta, show_social_links, show_scroll_indicator,
        is_visible, updated_at
      ) VALUES (
        1, $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        $10, $11, $12, $13, $14,
        $15, $16, $17, $18,
        $19, $20
      )`,
      [
        PROFILE.name,
        PROFILE.title,
        `${PROFILE.location} · ${PROFILE.education.degree} (${PROFILE.education.period})`,
        PROFILE.summary,
        DEFAULT_PORTRAIT,
        'View Experience',
        '#experience',
        'Contact',
        '#contact',
        PROFILE.linkedin,
        PROFILE.github,
        true,
        true,
        false,
        true,
        true,
        true,
        true,
        true,
        now,
      ]
    );
  }

  // Seed About Section (singleton id = 1)
  const existingAbout = await dbAllRaw(`SELECT id FROM about_section WHERE id = 1`);
  if (existingAbout.length === 0) {
    await dbRunRaw(
      `INSERT INTO about_section (
        id, kicker, heading, description, profile_image_url,
        personal_info_json, stats_json, highlights_json, is_visible, updated_at
      ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        'Profile',
        'About',
        PROFILE.summary,
        DEFAULT_PORTRAIT,
        JSON.stringify([
          { label: 'Location', value: PROFILE.location },
          { label: 'Languages', value: PROFILE.languages.join(' · ') },
        ]),
        JSON.stringify([]),
        JSON.stringify([]),
        true,
        now,
      ]
    );
  }

  // Seed Education (only if empty)
  const existingEdu = await dbAllRaw(`SELECT id FROM education_items LIMIT 1`);
  if (existingEdu.length === 0) {
    await dbRunRaw(
      `INSERT INTO education_items (
        id, institution, degree, dates, description, institution_logo_url,
        sort_order, is_visible, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9)`,
      [
        newId(),
        PROFILE.education.institution,
        PROFILE.education.degree,
        PROFILE.education.period,
        'Focused on financial accounting, corporate finance, econometrics, and economic analysis.',
        '',
        true,
        now,
        now,
      ]
    );
  }

  // Seed Experience (only if empty)
  const existingExp = await dbAllRaw(`SELECT id FROM experiences LIMIT 1`);
  if (existingExp.length === 0) {
    for (let i = 0; i < EXPERIENCE.length; i += 1) {
      const exp = EXPERIENCE[i];
      await dbRunRaw(
        `INSERT INTO experiences (
          id, company, job_title, employment_dates, is_current, responsibilities_json,
          company_logo_url, sort_order, is_visible, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          newId(),
          exp.company,
          exp.role,
          'Internship',
          false,
          JSON.stringify(exp.bullets),
          '',
          i,
          true,
          now,
          now,
        ]
      );
    }
  }

  // Seed Certifications (only if empty)
  const existingCerts = await dbAllRaw(`SELECT id FROM certifications LIMIT 1`);
  if (existingCerts.length === 0) {
    for (let i = 0; i < CERTIFICATIONS.length; i += 1) {
      const cert = CERTIFICATIONS[i];
      await dbRunRaw(
        `INSERT INTO certifications (
          id, title, category, issuer, date_label, sort_order, is_visible, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [newId(), cert.title, cert.category, '', '', i, true, now, now]
      );
    }
  }

  // Seed Skills & Areas of Interest (only if empty)
  const existingSkills = await dbAllRaw(`SELECT id FROM skills LIMIT 1`);
  if (existingSkills.length === 0) {
    let sortOrder = 0;
    for (const skillName of SKILLS) {
      await dbRunRaw(
        `INSERT INTO skills (
          id, name, category, icon_url, proficiency, show_proficiency,
          sort_order, is_visible, created_at, updated_at
        ) VALUES ($1, $2, $3, '', NULL, $4, $5, $6, $7, $8)`,
        [newId(), skillName, 'Core Skill', false, sortOrder++, true, now, now]
      );
    }
    for (const interest of AREAS_OF_INTEREST) {
      await dbRunRaw(
        `INSERT INTO skills (
          id, name, category, icon_url, proficiency, show_proficiency,
          sort_order, is_visible, created_at, updated_at
        ) VALUES ($1, $2, $3, '', NULL, $4, $5, $6, $7, $8)`,
        [newId(), interest, 'Area of Interest', false, sortOrder++, true, now, now]
      );
    }
  }

  // Seed Contact Settings (singleton id = 1)
  const existingContact = await dbAllRaw(`SELECT id FROM contact_settings WHERE id = 1`);
  if (existingContact.length === 0) {
    await dbRunRaw(
      `INSERT INTO contact_settings (
        id, kicker, heading, description, email, phone, location,
        linkedin_url, github_url, extra_social_links_json,
        show_contact_form, contact_form_heading, contact_form_email_label,
        contact_form_message_placeholder, is_visible, updated_at
      ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        'Get In Touch',
        'Contact',
        'Open to audit, risk management, and financial analysis opportunities.',
        PROFILE.email,
        PROFILE.phone,
        PROFILE.location,
        PROFILE.linkedin,
        PROFILE.github,
        JSON.stringify([]),
        true,
        'Send a Direct Message',
        'Your Email',
        'Share details about an opportunity or inquiry...',
        true,
        now,
      ]
    );
  }

  // Seed Resume Settings (singleton id = 1)
  const existingResume = await dbAllRaw(`SELECT id FROM resume_settings WHERE id = 1`);
  if (existingResume.length === 0) {
    await dbRunRaw(
      `INSERT INTO resume_settings (
        id, file_url, file_name, media_id, button_text, is_visible, updated_at
      ) VALUES (1, '', '', NULL, $1, $2, $3)`,
      ['Download Resume (PDF)', false, now]
    );
  }

  // Seed Global Settings (singleton id = 1)
  const existingSettings = await dbAllRaw(`SELECT id FROM global_settings WHERE id = 1`);
  if (existingSettings.length === 0) {
    await dbRunRaw(
      `INSERT INTO global_settings (
        id, website_title, website_description, logo_url, favicon_url,
        profile_name, profile_title, profile_location,
        social_urls_json, navigation_links_json, footer_text, copyright_text,
        seo_title, seo_description, og_image_url, canonical_url,
        default_project_image_url, default_avatar_url,
        section_visibility_json, announcement_banner_json, updated_at
      ) VALUES (1, $1, $2, '', '', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, '', '', $13, $14, $15, $16)`,
      [
        'Syed Umer Abdullah — Audit & Risk Portfolio',
        'Economics & Finance graduate portfolio targeting audit and risk management, featuring an interactive 3D Holographic Financial Constellation.',
        PROFILE.name,
        PROFILE.title,
        PROFILE.location,
        JSON.stringify({
          linkedin: PROFILE.linkedin,
          github: PROFILE.github,
          website: '',
          twitter: '',
        }),
        JSON.stringify([
          { id: 'about', label: 'About', href: '#about', is_visible: true, sort_order: 0 },
          { id: 'projects', label: 'Projects', href: '#projects', is_visible: true, sort_order: 1 },
          { id: 'experience', label: 'Experience', href: '#experience', is_visible: true, sort_order: 2 },
          { id: 'certifications', label: 'Certifications', href: '#certifications', is_visible: true, sort_order: 3 },
          { id: 'skills', label: 'Skills', href: '#skills', is_visible: true, sort_order: 4 },
          { id: 'contact', label: 'Contact', href: '#contact', is_visible: true, sort_order: 5 },
        ]),
        'Economics & Finance · Audit & Risk Management',
        `© ${new Date().getFullYear()} ${PROFILE.name}`,
        'Syed Umer Abdullah — Audit & Risk Portfolio',
        'Economics & Finance graduate portfolio targeting audit and risk management, featuring an interactive 3D Holographic Financial Constellation.',
        DEFAULT_PORTRAIT,
        DEFAULT_PORTRAIT,
        JSON.stringify({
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
        JSON.stringify({
          enabled: false,
          text: '',
          link_text: '',
          link_url: '',
        }),
        now,
      ]
    );
  }
}
