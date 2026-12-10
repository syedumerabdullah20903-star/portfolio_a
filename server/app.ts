import express from 'express';
import multer from 'multer';
import {
  AuthConfigError,
  checkEnvAdminCredentials,
  checkRateLimit,
  createAdminSession,
  getAuthStatus,
  hashPassword,
  isInitialSetupRequired,
  requireAdmin,
  requireRole,
  resetRateLimit,
  revokeAdminSession,
  SessionCreationError,
  verifyCsrfProtection,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import { DatabaseUnavailableError, dbAll, dbGet, dbRun, newId } from './db.ts';
import {
  deleteFromObjectStorage,
  inspectUploadedFile,
  MAX_MEDIA_BYTES,
  uploadToObjectStorage,
} from './media.ts';
import {
  createCertification,
  createContactSubmission,
  createEducation,
  createExperience,
  createMediaRecord,
  createProject,
  createService,
  createSkill,
  createTestimonial,
  deleteCertification,
  deleteContactSubmission,
  deleteEducation,
  deleteExperience,
  deleteMediaRecord,
  deleteProject,
  deleteService,
  deleteSkill,
  deleteTestimonial,
  getAboutSection,
  getAdminOverviewStats,
  getContactSettings,
  getGlobalSettings,
  getHeroSection,
  getMediaBlob,
  getPublicPortfolio,
  getPublishedProjectBySlug,
  getResumeSettings,
  listCertifications,
  listContactSubmissions,
  listEducation,
  listExperiences,
  listMediaItems,
  listProjects,
  listRevisions,
  listServices,
  listSkills,
  listTestimonials,
  markContactSubmissionRead,
  reorderTable,
  updateAboutSection,
  updateCertification,
  updateContactSettings,
  updateEducation,
  updateExperience,
  updateGlobalSettings,
  updateHeroSection,
  updateProject,
  updateResumeSettings,
  updateService,
  updateSkill,
  updateTestimonial,
} from './repository.ts';
import {
  aboutUpdateSchema,
  certificationSchema,
  contactSettingsSchema,
  contactSubmissionSchema,
  educationSchema,
  experienceSchema,
  globalSettingsSchema,
  heroUpdateSchema,
  loginSchema,
  profileUpdateSchema,
  projectSchema,
  reorderSchema,
  resumeSettingsSchema,
  serviceSchema,
  setupAdminSchema,
  skillSchema,
  testimonialSchema,
} from './validation.ts';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MEDIA_BYTES },
});

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers (never set X-Frame-Options so AI Studio iframe works cleanly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // =========================================================================
  // HEALTH & PUBLIC PORTFOLIO ENDPOINTS
  // =========================================================================
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/portfolio', async (_req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store, must-revalidate');
      const payload = await getPublicPortfolio();
      res.json(payload);
    } catch (err) {
      console.error('Failed to load public portfolio:', err);
      res.status(500).json({ error: 'Unable to load portfolio content' });
    }
  });

  app.get('/api/portfolio/projects/:slug', async (req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store, must-revalidate');
      const slug = String(req.params.slug || '').trim();
      const project = await getPublishedProjectBySlug(slug);
      if (!project) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }
      res.json(project);
    } catch (err) {
      console.error('Failed to load project:', err);
      res.status(500).json({ error: 'Unable to load project' });
    }
  });

  app.post('/api/portfolio/contact', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many messages sent. Please try again later.' });
      return;
    }

    const parsed = contactSubmissionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid message payload',
      });
      return;
    }

    try {
      const submission = await createContactSubmission(parsed.data);
      res.status(201).json({ id: submission.id, created_at: submission.created_at });
    } catch (err) {
      console.error('Contact submission error:', err);
      res.status(500).json({ error: 'Failed to submit message' });
    }
  });

  // Public media streaming route for DB-backed media blobs
  app.get('/api/media/:id/file', async (req, res) => {
    try {
      const blob = await getMediaBlob(String(req.params.id || ''));
      if (!blob) {
        res.status(404).json({ error: 'Media not found' });
        return;
      }
      const buf = Buffer.from(blob.dataBase64, 'base64');
      res.setHeader('Content-Type', blob.mimeType);
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      if (blob.mimeType === 'application/pdf') {
        res.setHeader('Content-Disposition', `inline; filename="${blob.filename}"`);
      }
      res.send(buf);
    } catch (err) {
      console.error('Media stream error:', err);
      res.status(500).json({ error: 'Unable to stream media' });
    }
  });

  // =========================================================================
  // AUTHENTICATION ENDPOINTS
  // =========================================================================
  app.get('/api/auth/me', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const status = await getAuthStatus(req);
      res.json(status);
    } catch (err) {
      console.error('Auth me error:', err);
      res.status(500).json({ error: 'Unable to inspect authentication state' });
    }
  });

  app.post('/api/auth/setup', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!verifyCsrfProtection(req)) {
      res.status(403).json({ error: 'Forbidden: Security check failed. Refresh the page and try again.' });
      return;
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`setup:${ip}`, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({ error: 'Too many attempts. Please wait and try again.' });
      return;
    }

    try {
      const setupRequired = await isInitialSetupRequired();
      if (!setupRequired) {
        res.status(403).json({
          error: 'Initial admin setup is already locked. Please sign in instead.',
        });
        return;
      }

      const parsed = setupAdminSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid setup fields',
        });
        return;
      }

      const email = parsed.data.email.trim().toLowerCase();
      const passwordHash = await hashPassword(parsed.data.password);
      const id = newId();
      const now = new Date().toISOString();

      await dbRun(
        `INSERT INTO admin_users (id, email, name, role, password_hash, avatar_url, last_login_at, created_at, updated_at)
         VALUES ($1, $2, $3, 'super_admin', $4, '', $5, $6, $7)`,
        [id, email, parsed.data.name, passwordHash, now, now, now]
      );

      const createdUser = {
        id,
        email,
        name: parsed.data.name,
        role: 'super_admin' as const,
        avatar_url: '',
        last_login_at: now,
        created_at: now,
      };

      await createAdminSession(req, res, createdUser);
      resetRateLimit(`setup:${ip}`);

      res.status(201).json({ user: createdUser });
    } catch (err) {
      if (err instanceof DatabaseUnavailableError) {
        res.status(503).json({ error: err.message });
        return;
      }
      if (err instanceof SessionCreationError) {
        res.status(500).json({ error: err.message });
        return;
      }
      console.error('Admin setup error:', err);
      res.status(500).json({ error: 'Failed to create initial administrator account' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!verifyCsrfProtection(req)) {
      res.status(403).json({ error: 'Forbidden: Security check failed. Refresh the page and try again.' });
      return;
    }

    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Valid email and password are required.',
      });
      return;
    }

    const email = parsed.data.email.trim().toLowerCase();
    const ip = getClientIp(req);
    const rateKey = `login:${ip}:${email}`;
    const rate = checkRateLimit(rateKey, 5, 15 * 60 * 1000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: `Too many login attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`,
      });
      return;
    }

    try {
      // 1. Check env-configured admin credentials first (works with DB or stateless serverless fallback)
      const envUser = await checkEnvAdminCredentials(email, parsed.data.password);
      if (envUser) {
        await createAdminSession(req, res, envUser);
        resetRateLimit(rateKey);
        res.json({ user: envUser });
        return;
      }

      // 2. Check database admin_users
      const dbUser = await dbGet<{
        id: string;
        email: string;
        name: string;
        role: string;
        password_hash: string;
        avatar_url: string;
        created_at: string;
      }>(`SELECT * FROM admin_users WHERE LOWER(TRIM(email)) = $1`, [email]);

      if (!dbUser || !(await verifyPassword(parsed.data.password, dbUser.password_hash))) {
        res.status(401).json({ error: 'Invalid credentials. Please check your email and password.' });
        return;
      }

      const now = new Date().toISOString();
      await dbRun(`UPDATE admin_users SET last_login_at = $1, updated_at = $2 WHERE id = $3`, [
        now,
        now,
        dbUser.id,
      ]);

      const publicUser = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        role: (dbUser.role === 'editor' ? 'editor' : 'super_admin') as 'super_admin' | 'editor',
        avatar_url: dbUser.avatar_url,
        last_login_at: now,
        created_at: dbUser.created_at,
      };

      await createAdminSession(req, res, publicUser);
      resetRateLimit(rateKey);

      res.json({ user: publicUser });
    } catch (err) {
      if (err instanceof AuthConfigError) {
        res.status(503).json({ error: err.message });
        return;
      }
      if (err instanceof DatabaseUnavailableError) {
        res.status(503).json({ error: err.message });
        return;
      }
      if (err instanceof SessionCreationError) {
        res.status(500).json({ error: 'Session creation failed. Please try again.' });
        return;
      }
      console.error('Login error:', err instanceof Error ? err.message : err);
      res.status(500).json({ error: 'Unexpected authentication error. Please try again.' });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!verifyCsrfProtection(req)) {
      res.status(403).json({ error: 'Forbidden: CSRF check failed' });
      return;
    }
    await revokeAdminSession(req, res);
    res.json({ ok: true });
  });

  // =========================================================================
  // PROTECTED ADMIN ROUTES (/api/admin/*)
  // =========================================================================
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/admin', requireAdmin);

  // Overview stats & recent revisions
  app.get('/api/admin/overview', async (_req, res) => {
    try {
      const stats = await getAdminOverviewStats();
      res.json(stats);
    } catch (err) {
      console.error('Overview error:', err);
      res.status(500).json({ error: 'Failed to load dashboard overview' });
    }
  });

  app.get('/api/admin/revisions', async (_req, res) => {
    try {
      const revisions = await listRevisions(50);
      res.json(revisions);
    } catch (err) {
      console.error('Revisions error:', err);
      res.status(500).json({ error: 'Failed to load revision history' });
    }
  });

  // Profile & account management
  app.put('/api/admin/profile', async (req: AuthenticatedRequest, res) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile fields' });
      return;
    }
    const admin = req.adminUser!;
    const now = new Date().toISOString();

    try {
      if (parsed.data.new_password) {
        if (!parsed.data.current_password) {
          res.status(400).json({ error: 'Current password is required to change password' });
          return;
        }
        const row = await dbGet<{ password_hash: string }>(
          `SELECT password_hash FROM admin_users WHERE id = $1`,
          [admin.id]
        );
        if (!row || !(await verifyPassword(parsed.data.current_password, row.password_hash))) {
          res.status(400).json({ error: 'Current password is incorrect' });
          return;
        }
        const nextHash = await hashPassword(parsed.data.new_password);
        await dbRun(
          `UPDATE admin_users SET name = $1, avatar_url = $2, password_hash = $3, updated_at = $4 WHERE id = $5`,
          [parsed.data.name, parsed.data.avatar_url, nextHash, now, admin.id]
        );
      } else {
        await dbRun(
          `UPDATE admin_users SET name = $1, avatar_url = $2, updated_at = $3 WHERE id = $4`,
          [parsed.data.name, parsed.data.avatar_url, now, admin.id]
        );
      }
      const updated = await dbGet<{
        id: string;
        email: string;
        name: string;
        role: string;
        avatar_url: string;
        last_login_at: string | null;
        created_at: string;
      }>(`SELECT id, email, name, role, avatar_url, last_login_at, created_at FROM admin_users WHERE id = $1`, [
        admin.id,
      ]);
      res.json({ user: updated });
    } catch (err) {
      console.error('Update profile error:', err);
      res.status(500).json({ error: 'Failed to update admin profile' });
    }
  });

  // Hero Section
  app.get('/api/admin/hero', async (_req, res) => {
    res.json(await getHeroSection());
  });

  app.put('/api/admin/hero', async (req: AuthenticatedRequest, res) => {
    const parsed = heroUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid hero fields' });
      return;
    }
    res.json(await updateHeroSection(parsed.data, req.adminUser!.email));
  });

  // About Section
  app.get('/api/admin/about', async (_req, res) => {
    res.json(await getAboutSection());
  });

  app.put('/api/admin/about', async (req: AuthenticatedRequest, res) => {
    const parsed = aboutUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid about fields' });
      return;
    }
    res.json(await updateAboutSection(parsed.data, req.adminUser!.email));
  });

  // Projects CRUD + Reorder
  app.get('/api/admin/projects', async (_req, res) => {
    res.json(await listProjects(false));
  });

  app.post('/api/admin/projects', async (req: AuthenticatedRequest, res) => {
    const parsed = projectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
      return;
    }
    try {
      const created = await createProject(parsed.data, req.adminUser!.email);
      res.status(201).json(created);
    } catch (err) {
      if (err instanceof Error && err.message === 'SLUG_CONFLICT') {
        res.status(409).json({ error: 'A project with that slug already exists' });
        return;
      }
      console.error('Create project error:', err);
      res.status(500).json({ error: 'Failed to create project' });
    }
  });

  app.put('/api/admin/projects/reorder', async (req: AuthenticatedRequest, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reorder list' });
      return;
    }
    await reorderTable('projects', parsed.data.ids, req.adminUser!.email);
    res.json({ ok: true });
  });

  app.put('/api/admin/projects/:id', async (req: AuthenticatedRequest, res) => {
    const parsed = projectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data' });
      return;
    }
    try {
      const updated = await updateProject(String(req.params.id), parsed.data, req.adminUser!.email);
      if (!updated) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }
      res.json(updated);
    } catch (err) {
      if (err instanceof Error && err.message === 'SLUG_CONFLICT') {
        res.status(409).json({ error: 'Another project already uses that slug' });
        return;
      }
      console.error('Update project error:', err);
      res.status(500).json({ error: 'Failed to update project' });
    }
  });

  app.delete('/api/admin/projects/:id', async (req: AuthenticatedRequest, res) => {
    const ok = await deleteProject(String(req.params.id), req.adminUser!.email);
    if (!ok) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Skills CRUD + Reorder
  app.get('/api/admin/skills', async (_req, res) => {
    res.json(await listSkills(false));
  });

  app.post('/api/admin/skills', async (req: AuthenticatedRequest, res) => {
    const parsed = skillSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid skill data' });
      return;
    }
    res.status(201).json(await createSkill(parsed.data, req.adminUser!.email));
  });

  app.put('/api/admin/skills/reorder', async (req: AuthenticatedRequest, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reorder list' });
      return;
    }
    await reorderTable('skills', parsed.data.ids, req.adminUser!.email);
    res.json({ ok: true });
  });

  app.put('/api/admin/skills/:id', async (req: AuthenticatedRequest, res) => {
    const parsed = skillSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid skill data' });
      return;
    }
    const updated = await updateSkill(String(req.params.id), parsed.data, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Skill not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/skills/:id', async (req: AuthenticatedRequest, res) => {
    const ok = await deleteSkill(String(req.params.id), req.adminUser!.email);
    if (!ok) {
      res.status(404).json({ error: 'Skill not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Experience CRUD + Reorder
  app.get('/api/admin/experience', async (_req, res) => {
    res.json(await listExperiences(false));
  });

  app.post('/api/admin/experience', async (req: AuthenticatedRequest, res) => {
    const parsed = experienceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid experience data' });
      return;
    }
    res.status(201).json(await createExperience(parsed.data, req.adminUser!.email));
  });

  app.put('/api/admin/experience/reorder', async (req: AuthenticatedRequest, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reorder list' });
      return;
    }
    await reorderTable('experiences', parsed.data.ids, req.adminUser!.email);
    res.json({ ok: true });
  });

  app.put('/api/admin/experience/:id', async (req: AuthenticatedRequest, res) => {
    const parsed = experienceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid experience data' });
      return;
    }
    const updated = await updateExperience(String(req.params.id), parsed.data, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Experience not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/experience/:id', async (req: AuthenticatedRequest, res) => {
    const ok = await deleteExperience(String(req.params.id), req.adminUser!.email);
    if (!ok) {
      res.status(404).json({ error: 'Experience not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Education CRUD + Reorder
  app.get('/api/admin/education', async (_req, res) => {
    res.json(await listEducation(false));
  });

  app.post('/api/admin/education', async (req: AuthenticatedRequest, res) => {
    const parsed = educationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid education data' });
      return;
    }
    res.status(201).json(await createEducation(parsed.data, req.adminUser!.email));
  });

  app.put('/api/admin/education/reorder', async (req: AuthenticatedRequest, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reorder list' });
      return;
    }
    await reorderTable('education_items', parsed.data.ids, req.adminUser!.email);
    res.json({ ok: true });
  });

  app.put('/api/admin/education/:id', async (req: AuthenticatedRequest, res) => {
    const parsed = educationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid education data' });
      return;
    }
    const updated = await updateEducation(String(req.params.id), parsed.data, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Education not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/education/:id', async (req: AuthenticatedRequest, res) => {
    const ok = await deleteEducation(String(req.params.id), req.adminUser!.email);
    if (!ok) {
      res.status(404).json({ error: 'Education not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Certifications CRUD
  app.get('/api/admin/certifications', async (_req, res) => {
    res.json(await listCertifications(false));
  });

  app.post('/api/admin/certifications', async (req: AuthenticatedRequest, res) => {
    const parsed = certificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid certification data' });
      return;
    }
    res.status(201).json(await createCertification(parsed.data, req.adminUser!.email));
  });

  app.put('/api/admin/certifications/:id', async (req: AuthenticatedRequest, res) => {
    const parsed = certificationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid certification data' });
      return;
    }
    const updated = await updateCertification(
      String(req.params.id),
      parsed.data,
      req.adminUser!.email
    );
    if (!updated) {
      res.status(404).json({ error: 'Certification not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/certifications/:id', async (req: AuthenticatedRequest, res) => {
    const ok = await deleteCertification(String(req.params.id), req.adminUser!.email);
    if (!ok) {
      res.status(404).json({ error: 'Certification not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Services CRUD + Reorder
  app.get('/api/admin/services', async (_req, res) => {
    res.json(await listServices(false));
  });

  app.post('/api/admin/services', async (req: AuthenticatedRequest, res) => {
    const parsed = serviceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data' });
      return;
    }
    res.status(201).json(await createService(parsed.data, req.adminUser!.email));
  });

  app.put('/api/admin/services/reorder', async (req: AuthenticatedRequest, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reorder list' });
      return;
    }
    await reorderTable('services', parsed.data.ids, req.adminUser!.email);
    res.json({ ok: true });
  });

  app.put('/api/admin/services/:id', async (req: AuthenticatedRequest, res) => {
    const parsed = serviceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data' });
      return;
    }
    const updated = await updateService(String(req.params.id), parsed.data, req.adminUser!.email);
    if (!updated) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/services/:id', async (req: AuthenticatedRequest, res) => {
    const ok = await deleteService(String(req.params.id), req.adminUser!.email);
    if (!ok) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Testimonials CRUD + Reorder
  app.get('/api/admin/testimonials', async (_req, res) => {
    res.json(await listTestimonials(false));
  });

  app.post('/api/admin/testimonials', async (req: AuthenticatedRequest, res) => {
    const parsed = testimonialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial data' });
      return;
    }
    res.status(201).json(await createTestimonial(parsed.data, req.adminUser!.email));
  });

  app.put('/api/admin/testimonials/reorder', async (req: AuthenticatedRequest, res) => {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reorder list' });
      return;
    }
    await reorderTable('testimonials', parsed.data.ids, req.adminUser!.email);
    res.json({ ok: true });
  });

  app.put('/api/admin/testimonials/:id', async (req: AuthenticatedRequest, res) => {
    const parsed = testimonialSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial data' });
      return;
    }
    const updated = await updateTestimonial(
      String(req.params.id),
      parsed.data,
      req.adminUser!.email
    );
    if (!updated) {
      res.status(404).json({ error: 'Testimonial not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/testimonials/:id', async (req: AuthenticatedRequest, res) => {
    const ok = await deleteTestimonial(String(req.params.id), req.adminUser!.email);
    if (!ok) {
      res.status(404).json({ error: 'Testimonial not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Contact Settings & Inbox Submissions
  app.get('/api/admin/contact', async (_req, res) => {
    res.json(await getContactSettings());
  });

  app.put('/api/admin/contact', async (req: AuthenticatedRequest, res) => {
    const parsed = contactSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid contact settings' });
      return;
    }
    res.json(await updateContactSettings(parsed.data, req.adminUser!.email));
  });

  app.get('/api/admin/submissions', async (_req, res) => {
    res.json(await listContactSubmissions());
  });

  app.patch('/api/admin/submissions/:id', async (req, res) => {
    const isRead = Boolean(req.body?.is_read);
    await markContactSubmissionRead(String(req.params.id), isRead);
    res.json({ ok: true });
  });

  app.delete('/api/admin/submissions/:id', async (req, res) => {
    await deleteContactSubmission(String(req.params.id));
    res.json({ ok: true });
  });

  // Resume Settings
  app.get('/api/admin/resume', async (_req, res) => {
    res.json(await getResumeSettings());
  });

  app.put('/api/admin/resume', async (req: AuthenticatedRequest, res) => {
    const parsed = resumeSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid resume settings' });
      return;
    }
    res.json(await updateResumeSettings(parsed.data, req.adminUser!.email));
  });

  // Global Settings (super_admin enforced)
  app.get('/api/admin/settings', async (_req, res) => {
    res.json(await getGlobalSettings());
  });

  app.put(
    '/api/admin/settings',
    requireRole(['super_admin']),
    async (req: AuthenticatedRequest, res) => {
      const parsed = globalSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid global settings',
        });
        return;
      }
      res.json(await updateGlobalSettings(parsed.data, req.adminUser!.email));
    }
  );

  // Team / Admin Users listing (super_admin only — never exposes password hashes)
  app.get('/api/admin/users', requireRole(['super_admin']), async (_req, res) => {
    const rows = await dbAll(
      `SELECT id, email, name, role, avatar_url, last_login_at, created_at FROM admin_users ORDER BY created_at ASC`
    );
    res.json(rows);
  });

  // Media Library Upload / List / Delete
  app.get('/api/admin/media', async (_req, res) => {
    res.json(await listMediaItems());
  });

  app.post(
    '/api/admin/media/upload',
    (req, res, next) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({ error: 'File exceeds the 10 MB upload limit.' });
            return;
          }
          res.status(400).json({ error: err.message });
          return;
        }
        if (err) {
          res.status(400).json({ error: 'File upload failed validation.' });
          return;
        }
        next();
      });
    },
    async (req: AuthenticatedRequest, res) => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No file uploaded' });
        return;
      }

      const check = inspectUploadedFile(file.buffer, file.mimetype, file.originalname);
      if (!check.valid) {
        res.status(400).json({ error: check.error });
        return;
      }

      const id = newId();
      const altText = String(req.body?.alt_text || '').trim().slice(0, 240);

      try {
        const uploaded = await uploadToObjectStorage({
          id,
          buffer: file.buffer,
          mimeType: file.mimetype,
          safeFilename: check.safeFilename,
        });

        const item = await createMediaRecord({
          id,
          filename: check.safeFilename,
          originalName: file.originalname.slice(0, 200),
          mimeType: file.mimetype,
          sizeBytes: file.size,
          mediaType: check.mediaType,
          storageProvider: uploaded.provider,
          url: uploaded.url,
          altText,
          dataBase64: uploaded.dataBase64,
          actorEmail: req.adminUser!.email,
        });
        res.status(201).json(item);
      } catch (err) {
        console.error('Upload storage error:', err);
        res.status(500).json({ error: 'Failed to store uploaded media' });
      }
    }
  );

  app.delete('/api/admin/media/:id', async (req: AuthenticatedRequest, res) => {
    const deleted = await deleteMediaRecord(String(req.params.id), req.adminUser!.email);
    if (!deleted) {
      res.status(404).json({ error: 'Media item not found' });
      return;
    }
    await deleteFromObjectStorage(deleted.storage_provider, deleted.url);
    res.json({ ok: true });
  });

  return app;
}
