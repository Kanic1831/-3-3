import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { eq } from 'drizzle-orm';
import { knowledgeItems } from '@/storage/database';
import { requireAdmin } from '@/lib/auth/server';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (Number.isNaN(id)) return NextResponse.json({ error: '无效ID' }, { status: 400 });

    const body = await request.json();
    const { ageGroup, domain, title, content, level, knowledgeBaseId, isDeleted } = body ?? {};

    const kbId = knowledgeBaseId ? Number(knowledgeBaseId) : undefined;
    if (knowledgeBaseId && Number.isNaN(kbId)) {
      return NextResponse.json({ error: '无效知识库ID' }, { status: 400 });
    }

    const db = await getDb();
    const [item] = await db
      .update(knowledgeItems)
      .set({
        knowledgeBaseId: kbId,
        ageGroup: ageGroup ?? undefined,
        domain: domain ?? undefined,
        title: title ?? undefined,
        content: content ?? undefined,
        level: level ?? undefined,
        isDeleted: isDeleted ?? undefined,
        updatedAt: new Date(),
      })
      .where(eq(knowledgeItems.id, id))
      .returning();

    if (!item) return NextResponse.json({ error: '未找到记录' }, { status: 404 });

    return NextResponse.json({ success: true, item });
  } catch (error) {
    console.error('更新知识条目失败:', error);
    return NextResponse.json({ error: '更新失败' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (Number.isNaN(id)) return NextResponse.json({ error: '无效ID' }, { status: 400 });

    const db = await getDb();
    const [item] = await db
      .update(knowledgeItems)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(knowledgeItems.id, id))
      .returning();

    if (!item) return NextResponse.json({ error: '未找到记录' }, { status: 404 });

    return NextResponse.json({ success: true, item });
  } catch (error) {
    console.error('删除知识条目失败:', error);
    return NextResponse.json({ error: '删除失败' }, { status: 500 });
  }
}
