import { NextRequest, NextResponse } from 'next/server';
import { knowledgeBases } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const seeds = [
      {
        name: '《3-6岁儿童学习与发展指南》',
        description: '教育部发布的权威指南，包含健康、语言、社会、科学、艺术五大领域的发展目标和典型表现',
        type: '3-6指南',
      },
      {
        name: '《亲历课程目标体系》',
        description: '园本课程目标体系，包含健康、语言、社会、科学、艺术五大领域的发展目标',
        type: '亲历课程',
      },
      {
        name: '《学科领域核心经验》',
        description: '学科核心经验框架，包含健康、语言、社会、科学、数学、音乐、美术的发展目标',
        type: '学科核心经验',
      },
    ];

    const created = [];
    for (const seed of seeds) {
      const existing = await db
        .select()
        .from(knowledgeBases)
        .where(eq(knowledgeBases.type, seed.type));

      if (existing && existing.length > 0) continue;

      const [kb] = await db.insert(knowledgeBases).values({
        name: seed.name,
        description: seed.description,
        type: seed.type,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).returning();
      created.push(kb);
    }

    return NextResponse.json({
      success: true,
      message: created.length > 0 ? '知识库创建成功' : '知识库已存在',
      data: created,
    });
  } catch (error) {
    console.error('初始化知识库失败:', error);
    return NextResponse.json(
      { error: '初始化知识库失败' },
      { status: 500 }
    );
  }
}
