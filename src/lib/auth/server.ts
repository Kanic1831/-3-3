import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { eq } from 'drizzle-orm';
import { users } from '@/storage/database';
import { AUTH_COOKIE_NAME, AuthPayload, signAuthToken, verifyAuthToken } from './token';

const DEFAULT_ADMIN_NAME = '管理员';

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function ensureAdminUser() {
  const db = await getDb();
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.role, 'admin'))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !password) {
    throw new Error('ADMIN_USERNAME or ADMIN_PASSWORD is not configured');
  }

  const passwordHash = await hashPassword(password);
  const [admin] = await db
    .insert(users)
    .values({
      username,
      password: passwordHash,
      role: 'admin',
      name: DEFAULT_ADMIN_NAME,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  return admin;
}

export async function createSessionToken(payload: AuthPayload): Promise<string> {
  return signAuthToken(payload);
}

export async function getSessionFromCookies(): Promise<AuthPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

export async function getSessionFromRequest(request: NextRequest): Promise<AuthPayload | null> {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAuthToken(token);
}

export async function requireAdmin(request: NextRequest): Promise<AuthPayload | null> {
  const session = await getSessionFromRequest(request);
  if (!session || session.role !== 'admin') return null;
  return session;
}
