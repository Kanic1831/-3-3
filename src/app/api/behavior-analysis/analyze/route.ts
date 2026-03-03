import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';
import { ragService } from '@/lib/ragService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ageGroup, observation, evidence } = body;

    if (!observation || !ageGroup || !evidence || !Array.isArray(evidence)) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    const evidenceText = evidence.map((e: string, i: number) => `${i + 1}. ${e}`).join('\n');

    // 使用RAG检索相关知识库内容
    let ragContext = '';
    try {
      const ragResults = await ragService.search(observation, 3, { ageGroup });
      ragContext = ragService.generateContext(ragResults);
    } catch (error) {
      console.error('RAG检索失败，将使用常规分析:', error);
      ragContext = '未能检索到相关的发展目标依据，请基于专业知识进行分析。';
    }

    const config = new Config();
    const client = new LLMClient(config);

    const systemPrompt = `你是一位专业的幼儿教育评价专家，擅长基于幼儿观察记录和证据行为进行专业的发展状态分析和教育支持策略建议。

年龄段：${ageGroup}

证据行为：
${evidenceText}

${ragContext}

你的任务是分两部分输出：

**第一部分：分析结果**
基于以上证据行为和相关发展目标，对该幼儿的发展状态进行专业解读，包括：
1. 发展水平的判断
2. 能力优势
3. 发展建议
4. 值得关注的点

**第二部分：支持策略**
针对该幼儿的发展状态，提供具体可落地的教育支持策略，包括：
1. 环境支持
2. 教师指导策略
3. 家园共育建议
4. 后续观察重点

请确保：
- 内容专业、具体、可操作
- 符合幼儿教育理念
- 语言简洁明了
- 体现因材施教原则
- 紧密结合《3-6岁儿童学习与发展指南》的目标`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: `观察记录：\n${observation}\n\n请开始分析。` },
    ];

    // 创建流式响应
    const stream = client.stream(messages, {
      temperature: 0.7,
      thinking: 'disabled',
    });

    // 创建SSE响应
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          let isAnalysis = true;
          let buffer = '';

          for await (const chunk of stream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              buffer += text;

              // 检测是否进入支持策略部分
              if (text.includes('支持策略') || text.includes('第二部分')) {
                // 如果之前有分析结果，先发送
                if (buffer.includes('**第一部分') || buffer.includes('分析结果')) {
                  const parts = buffer.split(/支持策略|第二部分/);
                  if (parts.length > 1) {
                    const analysisPart = parts[0]
                      .replace(/\*\*第一部分\*\*\s*/g, '')
                      .replace(/分析结果\s*/g, '')
                      .trim();

                    if (analysisPart) {
                      const analysisData = encoder.encode(
                        `data: ${JSON.stringify({ type: 'analysis', content: analysisPart })}\n\n`
                      );
                      controller.enqueue(analysisData);
                    }

                    buffer = parts[1];
                    isAnalysis = false;
                  }
                } else {
                  isAnalysis = false;
                }
              }

              // 继续发送内容
              if (!isAnalysis && buffer) {
                const strategyData = encoder.encode(
                  `data: ${JSON.stringify({ type: 'strategy', content: buffer })}\n\n`
                );
                controller.enqueue(strategyData);
                buffer = '';
              }
            }
          }

          // 发送剩余内容
          if (buffer) {
            const finalData = encoder.encode(
              `data: ${JSON.stringify({ type: isAnalysis ? 'analysis' : 'strategy', content: buffer })}\n\n`
            );
            controller.enqueue(finalData);
          }

          controller.close();
        } catch (error) {
          console.error('流式传输错误:', error);
          controller.error(error);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch (error) {
    console.error('分析失败:', error);
    return NextResponse.json(
      { error: '分析失败，请稍后重试' },
      { status: 500 }
    );
  }
}
