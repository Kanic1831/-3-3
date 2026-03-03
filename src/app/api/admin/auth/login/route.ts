import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { eq } from 'drizzle-orm';
import { users } from '@/storage/database';
import { AUTH_COOKIE_NAME, AuthPayload } from '@/lib/auth/token';
import { createSessionToken, ensureAdminUser, verifyPassword } from '@/lib/auth/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body ?? {};

    if (!username || !password) {
      return NextResponse.json({ error: '缺少用户名或密码' }, { status: 400 });
    }

    await ensureAdminUser();

    const db = await getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: '账号不存在或无权限' }, { status: 401 });
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
      return NextResponse.json({ error: '密码错误' }, { status: 401 });
    }

    const payload: AuthPayload = {
      sub: String(user.id),
      role: 'admin',
      username: user.username,
      name: user.name,
    };

    const token = await createSessionToken(payload);
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
      },
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error('登录失败:', error);
    return NextResponse.json({ error: '登录失败' }, { status: 500 });
  }
}
