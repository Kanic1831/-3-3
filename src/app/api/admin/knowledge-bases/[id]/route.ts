import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { eq } from 'drizzle-orm';
import { knowledgeBases } from '@/storage/database';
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
    if (Number.isNaN(id)) {
      return NextResponse.json({ error: '无效ID' }, { status: 400 });
    }

    const body = await request.json();
    const { name, description, type, isDeleted } = body ?? {};

    const db = await getDb();
    const [kb] = await db
      .update(knowledgeBases)
      .set({
        name: name ?? undefined,
        description: description ?? undefined,
        type: type ?? undefined,
        isDeleted: isDeleted ?? undefined,
        updatedAt: new Date(),
      })
      .where(eq(knowledgeBases.id, id))
      .returning();

    if (!kb) {
      return NextResponse.json({ error: '未找到记录' }, { status: 404 });
    }

    return NextResponse.json({ success: true, item: kb });
  } catch (error) {
    console.error('更新知识库失败:', error);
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
    if (Number.isNaN(id)) {
      return NextResponse.json({ error: '无效ID' }, { status: 400 });
    }

    const db = await getDb();
    const [kb] = await db
      .update(knowledgeBases)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(knowledgeBases.id, id))
      .returning();

    if (!kb) {
      return NextResponse.json({ error: '未找到记录' }, { status: 404 });
    }

    return NextResponse.json({ success: true, item: kb });
  } catch (error) {
    console.error('删除知识库失败:', error);
    return NextResponse.json({ error: '删除失败' }, { status: 500 });
  }
}
