import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { and, eq } from 'drizzle-orm';
import { knowledgeBases } from '@/storage/database';
import { requireAdmin } from '@/lib/auth/server';

export async function GET(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const includeDeleted = searchParams.get('includeDeleted') === 'true';
  const type = searchParams.get('type');

  const db = await getDb();
  const conditions = [];

  if (!includeDeleted) {
    conditions.push(eq(knowledgeBases.isDeleted, false));
  }
  if (type) {
    conditions.push(eq(knowledgeBases.type, type));
  }

  const rows = conditions.length > 0
    ? await db.select().from(knowledgeBases).where(and(...conditions)).orderBy(knowledgeBases.id)
    : await db.select().from(knowledgeBases).orderBy(knowledgeBases.id);

  return NextResponse.json({ items: rows });
}

export async function POST(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { name, description, type } = body ?? {};

    if (!name || !type) {
      return NextResponse.json({ error: '缺少必要字段' }, { status: 400 });
    }

    const db = await getDb();
    const [kb] = await db.insert(knowledgeBases).values({
      name,
      description: description ?? null,
      type,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    return NextResponse.json({ success: true, item: kb });
  } catch (error) {
    console.error('创建知识库失败:', error);
    return NextResponse.json({ error: '创建失败' }, { status: 500 });
  }
}
