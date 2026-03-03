import { NextRequest, NextResponse } from 'next/server';
import { ragService } from '@/lib/ragService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, topK = 5, ageGroup, domain, knowledgeBaseId } = body;

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: '查询文本不能为空' },
        { status: 400 }
      );
    }

    const results = await ragService.search(query, topK, {
      ageGroup,
      domain,
      knowledgeBaseId,
    });

    const context = ragService.generateContext(results);

    return NextResponse.json({
      success: true,
      chunks: results,
      context,
      count: results.length,
    });
  } catch (error) {
    console.error('语义搜索失败:', error);
    return NextResponse.json(
      { error: '语义搜索失败，请稍后重试' },
      { status: 500 }
    );
  }
}
