import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { Pool } from 'pg';

export type DbDriver = 'postgresql' | 'sqlite';

export class DatabaseUnavailableError extends Error {
  readonly code: string;
  constructor(message: string, code = 'DB_UNAVAILABLE') {
    super(message);
    this.name = 'DatabaseUnavailableError';
    this.code = code;
  }
}

interface SqliteStatement {
  all: (...params: unknown[]) => unknown[];
  get: (...params: unknown[]) => unknown;
  run: (...params: unknown[]) => { changes: number | bigint; lastInsertRowid: number | bigint };
}

interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

declare global {
  var _pgPool: Pool | undefined;
  var _sqliteDb: SqliteDatabase | undefined;
  var _sqliteEphemeral: boolean | undefined;
  var _dbInitPromise: Promise<void> | undefined;
}

export function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME
  );
}

export function getDbDriver(): DbDriver {
  return process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0
    ? 'postgresql'
    : 'sqlite';
}

export function isPersistentDatabaseConfigured(): boolean {
  if (getDbDriver() === 'postgresql') return true;
  if (isServerlessRuntime()) return false;
  return !global._sqliteEphemeral;
}

function shouldUsePgSsl(connString: string): boolean {
  const lower = connString.toLowerCase();
  if (lower.includes('sslmode=disable')) return false;
  if (
    lower.includes('sslmode=require') ||
    lower.includes('sslmode=verify-ca') ||
    lower.includes('sslmode=verify-full') ||
    lower.includes('ssl=true') ||
    lower.includes('vercel-storage') ||
    lower.includes('neon.tech') ||
    lower.includes('supabase') ||
    lower.includes('prisma-data') ||
    lower.includes('railway') ||
    lower.includes('render.com') ||
    lower.includes('rds.amazonaws.com')
  ) {
    return true;
  }
  try {
    const parsed = new URL(connString);
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
    return true;
  } catch {
    return isServerlessRuntime();
  }
}

function wrapDbError(err: unknown): DatabaseUnavailableError {
  if (err instanceof DatabaseUnavailableError) return err;
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : 'DB_ERROR';
  const rawMsg = err instanceof Error ? err.message : String(err);

  if (getDbDriver() === 'postgresql') {
    if (code === '28P01' || code === '28000') {
      return new DatabaseUnavailableError(
        'Database authentication failed. Check DATABASE_URL credentials.',
        code
      );
    }
    if (code === 'ENOTFOUND' || code === 'ECONNREFUSED' || code === 'ETIMEDOUT') {
      return new DatabaseUnavailableError(
        'Unable to reach PostgreSQL database. Check DATABASE_URL and network access.',
        code
      );
    }
    if (code === '3D000') {
      return new DatabaseUnavailableError(
        'Target PostgreSQL database does not exist. Check DATABASE_URL.',
        code
      );
    }
    return new DatabaseUnavailableError(
      'PostgreSQL database connection failed. Check DATABASE_URL configuration.',
      code
    );
  }

  if (code === 'EROFS' || code === 'EACCES' || rawMsg.includes('read-only')) {
    return new DatabaseUnavailableError(
      'Local database storage is read-only in this environment. Configure DATABASE_URL for persistent storage.',
      code
    );
  }

  return new DatabaseUnavailableError(
    'Local database unavailable. Configure DATABASE_URL for persistent storage.',
    code
  );
}

function getPgPool(): Pool {
  if (!global._pgPool) {
    const connString = process.env.DATABASE_URL!.trim();
    const useSsl = shouldUsePgSsl(connString);
    global._pgPool = new Pool({
      connectionString: connString,
      max: isServerlessRuntime() ? 5 : 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 12000,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
    global._pgPool.on('error', (err) => {
      console.error('Unexpected PostgreSQL pool error:', err);
    });
  }
  return global._pgPool;
}

async function getSqliteDb(): Promise<SqliteDatabase> {
  if (!global._sqliteDb) {
    let dbDir = path.resolve(process.cwd(), '.data');
    let ephemeral = false;

    if (isServerlessRuntime()) {
      dbDir = path.join(os.tmpdir(), 'portfolio-data');
      ephemeral = true;
    }

    try {
      if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
      }
      fs.accessSync(dbDir, fs.constants.W_OK);
    } catch {
      // Fallback to OS temp directory if project directory is read-only (e.g. serverless)
      dbDir = path.join(os.tmpdir(), 'portfolio-data');
      ephemeral = true;
      try {
        if (!fs.existsSync(dbDir)) {
          fs.mkdirSync(dbDir, { recursive: true });
        }
      } catch (dirErr) {
        throw wrapDbError(dirErr);
      }
    }

    const dbPath = path.join(dbDir, 'portfolio.db');
    try {
      // Dynamic import avoids bundling experimental node:sqlite when running on PostgreSQL
      const sqliteModule = (await import('node:sqlite')) as unknown as {
        DatabaseSync: new (filename: string) => SqliteDatabase;
      };
      const db = new sqliteModule.DatabaseSync(dbPath);
      db.exec('PRAGMA journal_mode = WAL;');
      db.exec('PRAGMA foreign_keys = ON;');
      global._sqliteDb = db;
      global._sqliteEphemeral = ephemeral;
    } catch (sqliteErr) {
      throw wrapDbError(sqliteErr);
    }
  }
  return global._sqliteDb;
}

function adaptSqlForSqlite(sql: string, params: unknown[]): { sql: string; params: unknown[] } {
  const mappedParams: unknown[] = [];
  // Replace $1, $2... positional placeholders outside single-quoted literals
  const adaptedSql = sql.replace(/\$(\d+)/g, (_match, idxStr) => {
    const idx = Number(idxStr) - 1;
    const val = params[idx];
    if (typeof val === 'boolean') {
      mappedParams.push(val ? 1 : 0);
    } else if (val === undefined) {
      mappedParams.push(null);
    } else {
      mappedParams.push(val);
    }
    return '?';
  });
  return { sql: adaptedSql, params: mappedParams };
}

export async function dbAllRaw<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  try {
    if (getDbDriver() === 'postgresql') {
      const res = await getPgPool().query(sql, params);
      return res.rows as T[];
    }
    const db = await getSqliteDb();
    const adapted = adaptSqlForSqlite(sql, params);
    return db.prepare(adapted.sql).all(...(adapted.params as never[])) as T[];
  } catch (err) {
    throw wrapDbError(err);
  }
}

export async function dbRunRaw(sql: string, params: unknown[] = []): Promise<void> {
  try {
    if (getDbDriver() === 'postgresql') {
      await getPgPool().query(sql, params);
      return;
    }
    const db = await getSqliteDb();
    const adapted = adaptSqlForSqlite(sql, params);
    db.prepare(adapted.sql).run(...(adapted.params as never[]));
  } catch (err) {
    throw wrapDbError(err);
  }
}

export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureDbInitialized();
  return dbAllRaw<T>(sql, params);
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await dbAll<T>(sql, params);
  return rows[0] ?? null;
}

export async function dbRun(sql: string, params: unknown[] = []): Promise<void> {
  await ensureDbInitialized();
  return dbRunRaw(sql, params);
}

const PG_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'super_admin',
  password_hash TEXT NOT NULL,
  avatar_url TEXT NOT NULL DEFAULT '',
  last_login_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  ip_address TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash);

CREATE TABLE IF NOT EXISTS hero_section (
  id INTEGER PRIMARY KEY,
  heading TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  kicker TEXT NOT NULL,
  introduction TEXT NOT NULL,
  profile_image_url TEXT NOT NULL DEFAULT '',
  primary_cta_text TEXT NOT NULL,
  primary_cta_href TEXT NOT NULL,
  secondary_cta_text TEXT NOT NULL,
  secondary_cta_href TEXT NOT NULL,
  linkedin_url TEXT NOT NULL DEFAULT '',
  github_url TEXT NOT NULL DEFAULT '',
  show_subtitle BOOLEAN NOT NULL DEFAULT TRUE,
  show_introduction BOOLEAN NOT NULL DEFAULT TRUE,
  show_profile_image BOOLEAN NOT NULL DEFAULT FALSE,
  show_primary_cta BOOLEAN NOT NULL DEFAULT TRUE,
  show_secondary_cta BOOLEAN NOT NULL DEFAULT TRUE,
  show_social_links BOOLEAN NOT NULL DEFAULT TRUE,
  show_scroll_indicator BOOLEAN NOT NULL DEFAULT TRUE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS about_section (
  id INTEGER PRIMARY KEY,
  kicker TEXT NOT NULL,
  heading TEXT NOT NULL,
  description TEXT NOT NULL,
  profile_image_url TEXT NOT NULL DEFAULT '',
  personal_info_json TEXT NOT NULL DEFAULT '[]',
  stats_json TEXT NOT NULL DEFAULT '[]',
  highlights_json TEXT NOT NULL DEFAULT '[]',
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL,
  cover_image_url TEXT NOT NULL DEFAULT '',
  gallery_images_json TEXT NOT NULL DEFAULT '[]',
  technologies_json TEXT NOT NULL DEFAULT '[]',
  github_url TEXT NOT NULL DEFAULT '',
  live_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Finance & Analytics',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft',
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  seo_og_image TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_projects_status_order ON projects(status, sort_order);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Core Skill',
  icon_url TEXT NOT NULL DEFAULT '',
  proficiency INTEGER,
  show_proficiency BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_skills_order ON skills(sort_order);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  company TEXT NOT NULL,
  job_title TEXT NOT NULL,
  employment_dates TEXT NOT NULL DEFAULT '',
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  responsibilities_json TEXT NOT NULL DEFAULT '[]',
  company_logo_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_experiences_order ON experiences(sort_order);

CREATE TABLE IF NOT EXISTS education_items (
  id TEXT PRIMARY KEY,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  dates TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  institution_logo_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_education_order ON education_items(sort_order);

CREATE TABLE IF NOT EXISTS certifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Certification',
  issuer TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT '',
  testimonial_text TEXT NOT NULL,
  client_image_url TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_settings (
  id INTEGER PRIMARY KEY,
  kicker TEXT NOT NULL,
  heading TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  linkedin_url TEXT NOT NULL DEFAULT '',
  github_url TEXT NOT NULL DEFAULT '',
  extra_social_links_json TEXT NOT NULL DEFAULT '[]',
  show_contact_form BOOLEAN NOT NULL DEFAULT TRUE,
  contact_form_heading TEXT NOT NULL DEFAULT 'Send a Message',
  contact_form_email_label TEXT NOT NULL DEFAULT 'Your Email',
  contact_form_message_placeholder TEXT NOT NULL DEFAULT 'Share details about an audit, risk, or finance opportunity...',
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS resume_settings (
  id INTEGER PRIMARY KEY,
  file_url TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  media_id TEXT,
  button_text TEXT NOT NULL DEFAULT 'Download Resume',
  is_visible BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS global_settings (
  id INTEGER PRIMARY KEY,
  website_title TEXT NOT NULL,
  website_description TEXT NOT NULL,
  logo_url TEXT NOT NULL DEFAULT '',
  favicon_url TEXT NOT NULL DEFAULT '',
  profile_name TEXT NOT NULL,
  profile_title TEXT NOT NULL,
  profile_location TEXT NOT NULL,
  social_urls_json TEXT NOT NULL DEFAULT '{}',
  navigation_links_json TEXT NOT NULL DEFAULT '[]',
  footer_text TEXT NOT NULL DEFAULT '',
  copyright_text TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  og_image_url TEXT NOT NULL DEFAULT '',
  canonical_url TEXT NOT NULL DEFAULT '',
  default_project_image_url TEXT NOT NULL DEFAULT '',
  default_avatar_url TEXT NOT NULL DEFAULT '',
  section_visibility_json TEXT NOT NULL DEFAULT '{}',
  announcement_banner_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_items (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  media_type TEXT NOT NULL,
  storage_provider TEXT NOT NULL DEFAULT 'database',
  url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS media_blobs (
  media_id TEXT PRIMARY KEY REFERENCES media_items(id) ON DELETE CASCADE,
  data_base64 TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS content_revisions (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  summary TEXT NOT NULL,
  snapshot_json TEXT NOT NULL DEFAULT '{}',
  actor_email TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_revisions_created ON content_revisions(created_at DESC);
`;

const SQLITE_SCHEMA_SQL = PG_SCHEMA_SQL.replace(/\bBOOLEAN\b/g, 'INTEGER')
  .replace(/\bDEFAULT TRUE\b/g, 'DEFAULT 1')
  .replace(/\bDEFAULT FALSE\b/g, 'DEFAULT 0');

export async function ensureDbInitialized(): Promise<void> {
  if (!global._dbInitPromise) {
    global._dbInitPromise = (async () => {
      try {
        if (getDbDriver() === 'postgresql') {
          const pool = getPgPool();
          await pool.query(PG_SCHEMA_SQL);
        } else {
          const db = await getSqliteDb();
          db.exec(SQLITE_SCHEMA_SQL);
        }
        const { seedDatabaseIfNeeded } = await import('./seed.ts');
        await seedDatabaseIfNeeded();
      } catch (err) {
        throw wrapDbError(err);
      }
    })().catch((err) => {
      global._dbInitPromise = undefined;
      throw err;
    });
  }
  return global._dbInitPromise;
}

export function newId(): string {
  return crypto.randomUUID();
}

export function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function toBool(val: unknown): boolean {
  return val === true || val === 1 || val === '1' || val === 'true';
}
