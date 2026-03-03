import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db'; // 改用上面那个新文件
import { knowledgeItems } from '@/storage/database';
import { eq, and } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const { ageGroup, domain } = await request.json();
    if (!ageGroup || !domain) return NextResponse.json({ error: '缺少参数' }, { status: 400 });

    const items = await db.select().from(knowledgeItems)
      .where(and(
        eq(knowledgeItems.ageGroup, ageGroup),
        eq(knowledgeItems.domain, domain),
        eq(knowledgeItems.isDeleted, false)
      ))
      .orderBy(knowledgeItems.level);

    return NextResponse.json({ success: true, count: items.length, items });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '未知错误';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
