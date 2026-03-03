import { NextRequest, NextResponse } from 'next/server';
import { caseManager } from '@/storage/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { domain, ageGroup } = body;

    if (!domain || !ageGroup) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    const cases = await caseManager.getCases({
      domain,
      ageGroup,
    });

    return NextResponse.json({ cases });
  } catch (error) {
    console.error('查询案例失败:', error);
    return NextResponse.json(
      { error: '查询失败，请稍后重试' },
      { status: 500 }
    );
  }
}
