import { NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { eq } from 'drizzle-orm';
import { knowledgeBases, knowledgeItems } from '@/storage/database';
import { ensureDatabaseInitialized } from '@/lib/database-init';

export async function POST() {
  try {
    const ok = await ensureDatabaseInitialized();
    if (!ok) {
      return NextResponse.json({ error: '初始化失败' }, { status: 500 });
    }

    const db = await getDb();
    const bases = await db
      .select()
      .from(knowledgeBases)
      .where(eq(knowledgeBases.isDeleted, false));

    const knowledgeBaseStats = await Promise.all(
      bases.map(async (base) => {
        const rows = await db
          .select({ id: knowledgeItems.id })
          .from(knowledgeItems)
          .where(eq(knowledgeItems.knowledgeBaseId, base.id));
        return {
          id: base.id,
          name: base.name,
          type: base.type,
          itemCount: rows.length,
        };
      })
    );

    return NextResponse.json({
      success: true,
      message: '数据库初始化完成',
      knowledgeBaseStats,
    });
  } catch (error) {
    console.error('自动初始化失败:', error);
    return NextResponse.json(
      {
        error: '初始化失败',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
