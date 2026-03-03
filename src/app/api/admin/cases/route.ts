import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { and, eq } from 'drizzle-orm';
import { cases } from '@/storage/database';
import { requireAdmin } from '@/lib/auth/server';

export async function GET(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const includeDeleted = searchParams.get('includeDeleted') === 'true';
  const domain = searchParams.get('domain');
  const ageGroup = searchParams.get('ageGroup');

  const conditions = [];
  if (!includeDeleted) conditions.push(eq(cases.isDeleted, false));
  if (domain) conditions.push(eq(cases.domain, domain));
  if (ageGroup) conditions.push(eq(cases.ageGroup, ageGroup));

  const db = await getDb();
  const rows = conditions.length > 0
    ? await db.select().from(cases).where(and(...conditions)).orderBy(cases.createdAt)
    : await db.select().from(cases).orderBy(cases.createdAt);

  return NextResponse.json({ items: rows });
}

export async function POST(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { title, domain, ageGroup, background, keyEvidence, evidenceAnalysis, supportStrategy } = body ?? {};

    if (!title || !domain || !ageGroup || !background || !keyEvidence || !evidenceAnalysis || !supportStrategy) {
      return NextResponse.json({ error: '缺少必要字段' }, { status: 400 });
    }

    const db = await getDb();
    const [item] = await db.insert(cases).values({
      title,
      domain,
      ageGroup,
      background,
      keyEvidence,
      evidenceAnalysis,
      supportStrategy,
      createdBy: Number(session.sub),
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    return NextResponse.json({ success: true, item });
  } catch (error) {
    console.error('创建案例失败:', error);
    return NextResponse.json({ error: '创建失败' }, { status: 500 });
  }
}
