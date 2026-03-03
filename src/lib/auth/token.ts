import { SignJWT, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';

export const AUTH_COOKIE_NAME = 'auth_token';

export type AuthRole = 'admin' | 'teacher';

export interface AuthPayload extends JWTPayload {
  sub: string;
  role: AuthRole;
  username: string;
  name: string;
}

function getSecretValue(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('AUTH_SECRET is not configured');
  }
  return secret;
}

export function getAuthSecret(): Uint8Array {
  return new TextEncoder().encode(getSecretValue());
}

export async function signAuthToken(payload: AuthPayload, expiresIn: string = '7d'): Promise<string> {
  const secret = getAuthSecret();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

export async function verifyAuthToken(token: string): Promise<AuthPayload | null> {
  try {
    const secret = getAuthSecret();
    const { payload } = await jwtVerify(token, secret);
    const role = payload.role as AuthRole | undefined;
    const sub = payload.sub as string | undefined;
    const username = payload.username as string | undefined;
    const name = payload.name as string | undefined;
    if (!role || !sub || !username || !name) return null;
    return { sub, role, username, name };
  } catch (error) {
    return null;
  }
}
