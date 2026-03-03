import { NextRequest, NextResponse } from 'next/server';
import { getDb } from 'coze-coding-dev-sdk';
import { and, eq } from 'drizzle-orm';
import { cases } from '@/storage/database';
import { requireAdmin } from '@/lib/auth/server';

interface CaseInput {
  title: string;
  domain: string;
  ageGroup: string;
  background: string;
  keyEvidence: string;
  evidenceAnalysis: string;
  supportStrategy: string;
}

export async function POST(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const items: CaseInput[] = await request.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: '请提供案例数组' }, { status: 400 });
    }

    const db = await getDb();
    let imported = 0;
    let skipped = 0;
    let failed = 0;

    for (const item of items) {
      try {
        const existing = await db
          .select()
          .from(cases)
          .where(
            and(
              eq(cases.title, item.title),
              eq(cases.domain, item.domain),
              eq(cases.ageGroup, item.ageGroup),
              eq(cases.isDeleted, false)
            )
          );

        if (existing.length > 0) {
          skipped++;
          continue;
        }

        await db.insert(cases).values({
          title: item.title,
          domain: item.domain,
          ageGroup: item.ageGroup,
          background: item.background,
          keyEvidence: item.keyEvidence,
          evidenceAnalysis: item.evidenceAnalysis,
          supportStrategy: item.supportStrategy,
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        imported++;
      } catch (error) {
        console.error('导入案例失败:', error);
        failed++;
      }
    }

    return NextResponse.json({ success: true, imported, skipped, failed, total: items.length });
  } catch (error) {
    console.error('导入案例失败:', error);
    return NextResponse.json({ error: '导入失败' }, { status: 500 });
  }
}
