import { NextRequest, NextResponse } from 'next/server';
import { analyzeBehavior } from '@/lib/behavior-analysis/analysis-service';

interface QueryPayload {
  inputText: string;
  ageHint?: string;
  dataSource?: 'guide-domain-goal-system' | 'database';
  teacherId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: QueryPayload = await request.json();
    const { inputText, ageHint } = body ?? {};

    if (!inputText || !inputText.trim()) {
      return NextResponse.json({ error: '请输入观察记录' }, { status: 400 });
    }

    const result = await analyzeBehavior({ inputText, ageHint });
    return NextResponse.json(result);
  } catch (error) {
    console.error('循证分析查询失败:', error);
    return NextResponse.json({ error: '查询失败，请稍后重试' }, { status: 500 });
  }
}
