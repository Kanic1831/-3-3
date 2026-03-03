import { NextRequest, NextResponse } from 'next/server';
import { ragService } from '@/lib/ragService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { knowledgeBaseId } = body;

    const result = await ragService.updateEmbeddings(knowledgeBaseId);

    return NextResponse.json({
      success: true,
      ...result,
      message: `成功更新 ${result.updated} 条记录，失败 ${result.failed} 条`,
    });
  } catch (error) {
    console.error('更新embedding失败:', error);
    return NextResponse.json(
      { error: '更新embedding失败，请稍后重试' },
      { status: 500 }
    );
  }
}
