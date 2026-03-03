import { NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { eq } from 'drizzle-orm';
import { knowledgeBases } from '@/storage/database';
import { ensureDatabaseInitialized } from '@/lib/database-init';
import { LOCAL_KNOWLEDGE_BASES } from '@/lib/knowledge/local-guide-domain';

export async function GET() {
  try {
    await ensureDatabaseInitialized();
    let items: Array<{
      id: number;
      name: string;
      type: string;
      description?: string | null;
      isDeleted?: boolean;
    }> = [];
    try {
      const db = await getDb();
      items = await db
        .select()
        .from(knowledgeBases)
        .where(eq(knowledgeBases.isDeleted, false))
        .orderBy(knowledgeBases.id);
    } catch (error) {
      console.error('数据库连接失败，使用本地知识库:', error);
    }

    if (items.length === 0) {
      items = [
        ...LOCAL_KNOWLEDGE_BASES,
        { id: -2, name: '《学科领域核心经验》', type: '学科核心经验' },
      ];
    }

    return NextResponse.json({ items });
  } catch (error) {
    console.error('获取知识库列表失败:', error);
    return NextResponse.json({ error: '获取失败' }, { status: 500 });
  }
}
