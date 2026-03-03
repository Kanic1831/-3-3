import { NextRequest, NextResponse } from 'next/server';
import { knowledgeItems } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';
import { eq, and } from 'drizzle-orm';

export interface KnowledgeItemInput {
  knowledgeBaseId: number;
  ageGroup: string;
  domain: string;
  title: string;
  content: string;
  level?: number;
}

export async function POST(request: NextRequest) {
  try {
    const items: KnowledgeItemInput[] = await request.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: '请提供知识条目数组' },
        { status: 400 }
      );
    }

    const db = await getDb();
    let imported = 0;
    let skipped = 0;
    let failed = 0;

    for (const item of items) {
      try {
        // 检查是否已存在
        const existing = await db
          .select()
          .from(knowledgeItems)
          .where(
            and(
              eq(knowledgeItems.knowledgeBaseId, item.knowledgeBaseId),
              eq(knowledgeItems.ageGroup, item.ageGroup),
              eq(knowledgeItems.domain, item.domain),
              eq(knowledgeItems.title, item.title),
              eq(knowledgeItems.isDeleted, false)
            )
          );

        if (existing && existing.length > 0) {
          skipped++;
          continue;
        }

        // 插入新条目
        await db.insert(knowledgeItems).values({
          knowledgeBaseId: item.knowledgeBaseId,
          ageGroup: item.ageGroup,
          domain: item.domain,
          title: item.title,
          content: item.content,
          level: item.level ?? 1,
          embedding: null, // 初始化为空，后续通过update-embeddings生成
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        imported++;
      } catch (e) {
        console.error('导入条目失败:', item.title, e);
        failed++;
      }
    }

    return NextResponse.json({
      success: true,
      imported,
      skipped,
      failed,
      total: items.length,
    });
  } catch (error) {
    console.error('导入知识库失败:', error);
    return NextResponse.json(
      { error: '导入知识库失败' },
      { status: 500 }
    );
  }
}
