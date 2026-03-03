import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { and, eq } from 'drizzle-orm';
import { knowledgeItems } from '@/storage/database';
import { requireAdmin } from '@/lib/auth/server';

export async function GET(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const includeDeleted = searchParams.get('includeDeleted') === 'true';
  const knowledgeBaseId = searchParams.get('knowledgeBaseId');
  const ageGroup = searchParams.get('ageGroup');
  const domain = searchParams.get('domain');

  const conditions = [];
  if (!includeDeleted) conditions.push(eq(knowledgeItems.isDeleted, false));
  if (knowledgeBaseId) {
    const parsedId = Number(knowledgeBaseId);
    if (!Number.isNaN(parsedId)) {
      conditions.push(eq(knowledgeItems.knowledgeBaseId, parsedId));
    }
  }
  if (ageGroup) conditions.push(eq(knowledgeItems.ageGroup, ageGroup));
  if (domain) conditions.push(eq(knowledgeItems.domain, domain));

  const db = await getDb();
  const rows = conditions.length > 0
    ? await db.select().from(knowledgeItems).where(and(...conditions)).orderBy(knowledgeItems.level, knowledgeItems.id)
    : await db.select().from(knowledgeItems).orderBy(knowledgeItems.level, knowledgeItems.id);

  return NextResponse.json({ items: rows });
}

export async function POST(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { knowledgeBaseId, ageGroup, domain, title, content, level } = body ?? {};

    if (!knowledgeBaseId || !ageGroup || !domain || !title || !content) {
      return NextResponse.json({ error: '缺少必要字段' }, { status: 400 });
    }

    const kbId = Number(knowledgeBaseId);
    if (Number.isNaN(kbId)) {
      return NextResponse.json({ error: '无效知识库ID' }, { status: 400 });
    }

    const db = await getDb();
    const [item] = await db.insert(knowledgeItems).values({
      knowledgeBaseId: kbId,
      ageGroup,
      domain,
      title,
      content,
      level: level ?? 1,
      embedding: null,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    return NextResponse.json({ success: true, item });
  } catch (error) {
    console.error('创建知识条目失败:', error);
    return NextResponse.json({ error: '创建失败' }, { status: 500 });
  }
}
