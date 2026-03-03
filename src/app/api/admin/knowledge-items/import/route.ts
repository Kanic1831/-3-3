import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { and, eq } from 'drizzle-orm';
import { knowledgeItems } from '@/storage/database';
import { requireAdmin } from '@/lib/auth/server';

interface KnowledgeItemInput {
  knowledgeBaseId: number;
  ageGroup: string;
  domain: string;
  title: string;
  content: string;
  level?: number;
}

export async function POST(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const items: KnowledgeItemInput[] = await request.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: '请提供知识条目数组' }, { status: 400 });
    }

    const db = await getDb();
    let imported = 0;
    let skipped = 0;
    let failed = 0;

    for (const item of items) {
      try {
        const kbId = Number(item.knowledgeBaseId);
        if (Number.isNaN(kbId)) {
          failed++;
          continue;
        }

        const existing = await db
          .select()
          .from(knowledgeItems)
          .where(
            and(
              eq(knowledgeItems.knowledgeBaseId, kbId),
              eq(knowledgeItems.ageGroup, item.ageGroup),
              eq(knowledgeItems.domain, item.domain),
              eq(knowledgeItems.title, item.title),
              eq(knowledgeItems.isDeleted, false)
            )
          );

        if (existing.length > 0) {
          skipped++;
          continue;
        }

        await db.insert(knowledgeItems).values({
          knowledgeBaseId: kbId,
          ageGroup: item.ageGroup,
          domain: item.domain,
          title: item.title,
          content: item.content,
          level: item.level ?? 1,
          embedding: null,
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        imported++;
      } catch (error) {
        console.error('导入知识条目失败:', error);
        failed++;
      }
    }

    return NextResponse.json({ success: true, imported, skipped, failed, total: items.length });
  } catch (error) {
    console.error('导入知识条目失败:', error);
    return NextResponse.json({ error: '导入失败' }, { status: 500 });
  }
}
