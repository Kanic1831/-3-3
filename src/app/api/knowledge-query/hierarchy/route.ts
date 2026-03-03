import { NextRequest, NextResponse } from 'next/server';
import { knowledgeBases, knowledgeItems } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';
import { eq, and } from 'drizzle-orm';
import { ensureDatabaseInitialized } from '@/lib/database-init';
import {
  resolveLocalKnowledgeBase,
  mapGuideDomainToKnowledgeItems,
} from '@/lib/knowledge/local-guide-domain';
import { loadSubjectCoreExperienceItems } from '@/lib/knowledge/subject-core-experience';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ageGroup, domain, knowledgeBaseId, knowledgeBaseType, knowledgeBase } = body;

    if (!ageGroup || !domain) {
      return NextResponse.json(
        { error: '缺少必要参数：ageGroup 和 domain' },
        { status: 400 }
      );
    }

    console.log('收到层级查询请求:', { ageGroup, domain });

    const kbTypeInput = knowledgeBaseType || knowledgeBase;
    const localBase = resolveLocalKnowledgeBase(knowledgeBaseId, kbTypeInput);
    const useSubjectCore = kbTypeInput === '学科核心经验' || knowledgeBaseId === -2;

    if (localBase) {
      const items = mapGuideDomainToKnowledgeItems(localBase.records, localBase.id)
        .filter((item) => item.ageGroup === ageGroup && item.domain === domain)
        .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));

      return NextResponse.json({
        success: true,
        items,
        count: items.length,
      });
    }

    if (useSubjectCore) {
      const items = loadSubjectCoreExperienceItems()
        .filter((item) => item.ageGroup === ageGroup && item.domain === domain)
        .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));

      return NextResponse.json({
        success: true,
        items,
        count: items.length,
      });
    }

    // 自动初始化数据库（如果为空）
    await ensureDatabaseInitialized();

    const db = await getDb();
    console.log('数据库连接成功');

    let kbId: number | undefined = knowledgeBaseId ? Number(knowledgeBaseId) : undefined;
    if (kbId !== undefined && Number.isNaN(kbId)) {
      kbId = undefined;
    }
    if (!kbId && kbTypeInput) {
      const [kb] = await db
        .select()
        .from(knowledgeBases)
        .where(eq(knowledgeBases.type, kbTypeInput));
      if (kb) kbId = kb.id;
    }

    const conditions = [
      eq(knowledgeItems.ageGroup, ageGroup),
      eq(knowledgeItems.domain, domain),
      eq(knowledgeItems.isDeleted, false),
    ];
    if (kbId) {
      conditions.push(eq(knowledgeItems.knowledgeBaseId, kbId));
    }

    const items = await db
      .select()
      .from(knowledgeItems)
      .where(and(...conditions))
      .orderBy(knowledgeItems.level, knowledgeItems.id);

    console.log(`查询完成，找到 ${items.length} 条记录`);

    return NextResponse.json({
      success: true,
      items,
      count: items.length,
    });
  } catch (error) {
    console.error('层级查询失败:', error);
    return NextResponse.json(
      {
        error: '查询失败',
        details: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
