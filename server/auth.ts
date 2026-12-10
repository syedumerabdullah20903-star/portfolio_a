import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import type {
  AdminRole,
  AdminUserPublic,
  AuthDiagnostics,
  AuthMeResponse,
} from '../src/types/cms.ts';
import {
  DatabaseUnavailableError,
  dbAll,
  dbGet,
  dbRun,
  ensureDbInitialized,
  getDbDriver,
  isPersistentDatabaseConfigured,
  isServerlessRuntime,
  newId,
} from './db.ts';

export const SESSION_COOKIE_NAME = 'portfolio_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthConfigError';
  }
}

export class SessionCreationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SessionCreationError';
  }
}

// Session signing secret from env with ephemeral in-memory fallback for zero-config preview
const ENV_SESSION_SECRET = process.env.SESSION_SECRET?.trim() || '';
const RUNTIME_SIGNING_SECRET =
  ENV_SESSION_SECRET.length > 0
    ? ENV_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export function isSessionSecretConfigured(): boolean {
  return ENV_SESSION_SECRET.length > 0;
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

// Sliding window rate limiter for auth & contact form endpoints
interface RateEntry {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateEntry>();

export function checkRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = rateBuckets.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetRateLimit(bucketKey: string): void {
  rateBuckets.delete(bucketKey);
}

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

export function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = storedHash.split(':');
    if (parts.length !== 2) {
      resolve(false);
      return;
    }
    const [salt, keyHex] = parts;
    if (!salt || !keyHex) {
      resolve(false);
      return;
    }
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) {
        resolve(false);
        return;
      }
      const keyBuf = Buffer.from(keyHex, 'hex');
      if (keyBuf.length !== derivedKey.length) {
        resolve(false);
        return;
      }
      resolve(crypto.timingSafeEqual(keyBuf, derivedKey));
    });
  });
}

function signSessionValue(payload: string): string {
  const sig = crypto
    .createHmac('sha256', RUNTIME_SIGNING_SECRET)
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

function verifySignedValue(cookieValue: string): string | null {
  const dotIdx = cookieValue.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const payload = cookieValue.slice(0, dotIdx);
  const sigHex = cookieValue.slice(dotIdx + 1);
  if (!payload || !sigHex) return null;

  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SIGNING_SECRET)
    .update(payload)
    .digest('hex');

  const sigBuf = Buffer.from(sigHex, 'hex');
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return payload;
}

function signStatelessSession(user: AdminUserPublic): string {
  const claims = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
    iat: Date.now(),
  };
  const encoded = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  return signSessionValue(`st.${encoded}`);
}

function verifyStatelessSessionPayload(payload: string): AdminUserPublic | null {
  if (!payload.startsWith('st.')) return null;
  const encoded = payload.slice(3);
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      id?: string;
      email?: string;
      name?: string;
      role?: string;
      exp?: number;
      iat?: number;
    };
    if (!parsed.id || !parsed.email || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Date.now()) return null;
    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name || 'Administrator',
      role: (parsed.role === 'editor' ? 'editor' : 'super_admin') as AdminRole,
      avatar_url: '',
      last_login_at: new Date(parsed.iat || Date.now()).toISOString(),
      created_at: new Date(parsed.iat || Date.now()).toISOString(),
    };
  } catch {
    return null;
  }
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isRequestHttps(req: Request): boolean {
  if (req.secure || process.env.VERCEL === '1') return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true;
  if (req.headers['x-forwarded-ssl'] === 'on') return true;
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.startsWith('https://')) return true;
  return false;
}

export function setSessionCookie(req: Request, res: Response, signedValue: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const isHttps = isRequestHttps(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(signedValue)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = isRequestHttps(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function createAdminSession(
  req: Request,
  res: Response,
  user: AdminUserPublic
): Promise<void> {
  // Use DB-backed revocable session when a persistent DB is configured and user has a DB record
  if (user.id !== 'env-super-admin' && isPersistentDatabaseConfigured()) {
    try {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
      const now = new Date().toISOString();
      const ip =
        (typeof req.headers['x-forwarded-for'] === 'string'
          ? req.headers['x-forwarded-for'].split(',')[0].trim()
          : req.ip) || '';
      const ua = String(req.headers['user-agent'] || '').slice(0, 240);

      await dbRun(
        `INSERT INTO admin_sessions (id, user_id, token_hash, expires_at, ip_address, user_agent, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [newId(), user.id, tokenHash, expiresAt, ip, ua, now]
      );

      // Clean up expired sessions opportunistically
      await dbRun(`DELETE FROM admin_sessions WHERE expires_at < $1`, [now]);

      setSessionCookie(req, res, signSessionValue(rawToken));
      return;
    } catch (err) {
      if (!(err instanceof DatabaseUnavailableError)) {
        throw new SessionCreationError('Session creation failed.');
      }
      // Fall through only for stateless env admin below
      if (!process.env.ADMIN_PASSCODE?.trim()) {
        throw err;
      }
    }
  }

  try {
    setSessionCookie(req, res, signStatelessSession(user));
  } catch {
    throw new SessionCreationError('Session creation failed.');
  }
}

export async function revokeAdminSession(req: Request, res: Response): Promise<void> {
  const cookies = parseCookies(req.headers.cookie);
  const cookieVal = cookies[SESSION_COOKIE_NAME];
  if (cookieVal) {
    const payload = verifySignedValue(cookieVal);
    if (payload && !payload.startsWith('st.')) {
      try {
        await dbRun(`DELETE FROM admin_sessions WHERE token_hash = $1`, [hashToken(payload)]);
      } catch {
        // Clear cookie even if DB is temporarily unreachable
      }
    }
  }
  clearSessionCookie(req, res);
}

export interface AuthenticatedRequest extends Request {
  adminUser?: AdminUserPublic;
}

export async function resolveAdminFromRequest(req: Request): Promise<AdminUserPublic | null> {
  const cookies = parseCookies(req.headers.cookie);
  const cookieVal = cookies[SESSION_COOKIE_NAME];
  if (!cookieVal) return null;

  const payload = verifySignedValue(cookieVal);
  if (!payload) return null;

  if (payload.startsWith('st.')) {
    return verifyStatelessSessionPayload(payload);
  }

  const tokenHash = hashToken(payload);
  const now = new Date().toISOString();

  const row = await dbGet<{
    id: string;
    email: string;
    name: string;
    role: string;
    avatar_url: string;
    last_login_at: string | null;
    created_at: string;
    expires_at: string;
  }>(
    `SELECT u.id, u.email, u.name, u.role, u.avatar_url, u.last_login_at, u.created_at, s.expires_at
     FROM admin_sessions s
     INNER JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = $1`,
    [tokenHash]
  );

  if (!row || row.expires_at < now) {
    if (row) {
      await dbRun(`DELETE FROM admin_sessions WHERE token_hash = $1`, [tokenHash]);
    }
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: (row.role === 'editor' ? 'editor' : 'super_admin') as AdminRole,
    avatar_url: row.avatar_url,
    last_login_at: row.last_login_at,
    created_at: row.created_at,
  };
}

export async function isInitialSetupRequired(): Promise<boolean> {
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
    return false;
  }
  const rows = await dbAll<{ id: string }>(`SELECT id FROM admin_users LIMIT 1`);
  return rows.length === 0;
}

export async function getAuthStatus(req: Request): Promise<AuthMeResponse> {
  const envPass = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const envEmail = Boolean(process.env.ADMIN_EMAIL?.trim());
  const envAdminMissingEmail = envPass && !envEmail;
  const envAdminConfigured = envPass && envEmail;
  const serverless = isServerlessRuntime();
  const sessionSecretConfigured = isSessionSecretConfigured();

  let dbDriver: AuthDiagnostics['databaseDriver'] = getDbDriver();
  let dbError: string | null = null;
  let setupRequired = false;
  let user: AdminUserPublic | null = null;

  try {
    await ensureDbInitialized();
    const [setupReq, resolvedUser] = await Promise.all([
      isInitialSetupRequired(),
      resolveAdminFromRequest(req),
    ]);
    setupRequired = setupReq;
    user = resolvedUser;
  } catch (err) {
    dbDriver = 'unavailable';
    dbError =
      err instanceof Error
        ? err.message
        : 'Database connection could not be initialized.';
    // Still allow stateless env-admin cookie check when DB is unavailable
    try {
      user = await resolveAdminFromRequest(req);
    } catch {
      user = null;
    }
    setupRequired = false;
  }

  const persistentDatabase =
    dbDriver !== 'unavailable' && isPersistentDatabaseConfigured();

  let configError: string | null = null;
  if (envAdminMissingEmail) {
    configError =
      'Server authentication configuration is incomplete: ADMIN_PASSCODE is set without ADMIN_EMAIL.';
  } else if (dbError && !envAdminConfigured) {
    configError = dbError;
  } else if (serverless && !persistentDatabase && !envAdminConfigured) {
    configError =
      'Vercel serverless runtime detected without DATABASE_URL (PostgreSQL). Configure DATABASE_URL, SESSION_SECRET, or ADMIN_EMAIL + ADMIN_PASSCODE in Vercel Environment Variables.';
  } else if (serverless && !sessionSecretConfigured) {
    configError =
      'SESSION_SECRET is not set on this serverless deployment. Add SESSION_SECRET in Vercel Environment Variables so login sessions stay valid across requests.';
  }

  return {
    authenticated: Boolean(user),
    setupRequired,
    user,
    diagnostics: {
      databaseDriver: dbDriver,
      persistentDatabase,
      isServerless: serverless,
      envAdminConfigured,
      envAdminMissingEmail,
      sessionSecretConfigured,
      configError,
    },
  };
}

export function verifyCsrfProtection(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

  // Accept explicit custom request header OR strict matching Origin/Host
  const customHeader = req.headers['x-requested-with'];
  if (customHeader === 'PortfolioAdmin' || customHeader === 'XMLHttpRequest') {
    return true;
  }

  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === String(host).split(',')[0].trim();
    } catch {
      return false;
    }
  }
  return false;
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!verifyCsrfProtection(req)) {
    res.status(403).json({ error: 'Forbidden: CSRF verification failed' });
    return;
  }
  try {
    const user = await resolveAdminFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized: Please sign in to continue' });
      return;
    }
    req.adminUser = user;
    next();
  } catch (err) {
    if (err instanceof DatabaseUnavailableError) {
      res.status(503).json({ error: err.message });
      return;
    }
    console.error('Auth verification error:', err);
    res.status(500).json({ error: 'Session verification failed' });
  }
}

export function requireRole(allowedRoles: AdminRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.adminUser || !allowedRoles.includes(req.adminUser.role)) {
      res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
      return;
    }
    next();
  };
}

export async function checkEnvAdminCredentials(
  email: string,
  password: string
): Promise<AdminUserPublic | null> {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (!envPass) return null;

  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!envEmail) {
    throw new AuthConfigError(
      'Missing authentication configuration: ADMIN_PASSCODE is set without ADMIN_EMAIL.'
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!constantTimeStringEqual(normalizedEmail, envEmail)) {
    return null;
  }
  if (!constantTimeStringEqual(password, envPass)) {
    return null;
  }

  const now = new Date().toISOString();
  // Sync with DB user if DB is available, otherwise fall back cleanly to stateless env admin
  try {
    let existing = await dbGet<{
      id: string;
      email: string;
      name: string;
      role: string;
      avatar_url: string;
      last_login_at: string | null;
      created_at: string;
    }>(
      `SELECT id, email, name, role, avatar_url, last_login_at, created_at FROM admin_users WHERE email = $1`,
      [envEmail]
    );

    if (!existing) {
      const hashed = await hashPassword(envPass);
      const id = newId();
      await dbRun(
        `INSERT INTO admin_users (id, email, name, role, password_hash, avatar_url, last_login_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [id, envEmail, 'Syed Umer Abdullah', 'super_admin', hashed, '', now, now, now]
      );
      existing = await dbGet(
        `SELECT id, email, name, role, avatar_url, last_login_at, created_at FROM admin_users WHERE id = $1`,
        [id]
      );
    } else {
      await dbRun(`UPDATE admin_users SET last_login_at = $1, updated_at = $2 WHERE id = $3`, [
        now,
        now,
        existing.id,
      ]);
    }

    if (existing) {
      return {
        id: existing.id,
        email: existing.email,
        name: existing.name,
        role: 'super_admin',
        avatar_url: existing.avatar_url,
        last_login_at: now,
        created_at: existing.created_at,
      };
    }
  } catch (err) {
    if (!(err instanceof DatabaseUnavailableError)) {
      throw err;
    }
  }

  return {
    id: 'env-super-admin',
    email: envEmail,
    name: 'Syed Umer Abdullah',
    role: 'super_admin',
    avatar_url: '',
    last_login_at: now,
    created_at: now,
  };
}
