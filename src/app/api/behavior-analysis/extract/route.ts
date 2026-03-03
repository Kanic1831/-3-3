import { NextRequest, NextResponse } from 'next/server';
import { LLMClient, Config } from 'coze-coding-dev-sdk';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ageGroup, observation } = body;

    if (!observation || !ageGroup) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    const config = new Config();
    const client = new LLMClient(config);

    const systemPrompt = `你是一位专业的幼儿教育专家，擅长从幼儿观察记录中提取能够体现幼儿发展状态的关键证据行为。

你的任务是：
1. 仔细阅读幼儿观察记录
2. 提取其中能够体现幼儿发展状态的关键行为描述
3. 每个证据行为应该是一个完整的句子
4. 返回的证据行为数量不超过5个
5. 返回格式必须是JSON数组，例如：["证据1", "证据2", "证据3"]

年龄段：${ageGroup}`;

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: `请从以下观察记录中提取证据行为：\n\n${observation}` },
    ];

    const response = await client.invoke(messages, {
      temperature: 0.3,
      thinking: 'disabled',
    });

    // 尝试解析返回的内容
    let evidence: string[] = [];
    try {
      // 尝试直接解析
      evidence = JSON.parse(response.content);
    } catch (e) {
      // 如果解析失败，尝试提取JSON部分
      const jsonMatch = response.content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          evidence = JSON.parse(jsonMatch[0]);
        } catch (e2) {
          // 如果还是失败，按行分割
          const lines = response.content
            .split('\n')
            .filter(line => line.trim())
            .filter(line => line.trim().startsWith('-') || line.trim().startsWith('•') || /^\d+[\.\)]/.test(line.trim()))
            .map(line => line.replace(/^[-•\d\.\)]\s*/, '').trim());
          evidence = lines.length > 0 ? lines : [response.content.trim()];
        }
      } else {
        evidence = [response.content.trim()];
      }
    }

    return NextResponse.json({ evidence });
  } catch (error) {
    console.error('提取证据失败:', error);
    return NextResponse.json(
      { error: '提取失败，请稍后重试' },
      { status: 500 }
    );
  }
}
