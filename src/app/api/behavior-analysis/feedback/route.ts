import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const record = {
      requestId: body.requestId,
      teacherId: body.teacherId ?? 'anonymous',
      inputText: body.inputText,
      presentedCandidates: body.presentedCandidates ?? [],
      userAction: body.userAction,
      chosenTargetId: body.chosenTargetId ?? null,
      userNote: body.userNote ?? null,
      timestamp: body.timestamp ?? new Date().toISOString(),
    };

    const dir = path.join(process.cwd(), 'tmp');
    const filePath = path.join(dir, 'behavior-feedback.jsonl');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.appendFileSync(filePath, `${JSON.stringify(record)}\n`, 'utf-8');

    return NextResponse.json({ success: true, requestId: `req-${Date.now()}` });
  } catch (error) {
    console.error('反馈记录失败:', error);
    return NextResponse.json({ error: '反馈失败' }, { status: 500 });
  }
}
