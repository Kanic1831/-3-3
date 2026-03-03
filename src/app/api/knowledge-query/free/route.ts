import { NextRequest, NextResponse } from 'next/server';
import { knowledgeBases, knowledgeItems } from '@/storage/database';
import { getDb, LLMClient, Config } from 'coze-coding-dev-sdk';
import { eq, and, sql } from 'drizzle-orm';
import { ensureDatabaseInitialized } from '@/lib/database-init';
import {
  resolveLocalKnowledgeBase,
  mapGuideDomainToKnowledgeItems,
} from '@/lib/knowledge/local-guide-domain';
import { rankBySimilarity } from '@/lib/behavior-retrieval';
import { loadSubjectCoreExperienceItems } from '@/lib/knowledge/subject-core-experience';
import type { KnowledgeItem as QueryKnowledgeItem } from '@/types/knowledge';

const AGE_GROUPS = ['3-4岁', '4-5岁', '5-6岁'];
const DOMAINS_DEFAULT = ['健康', '社会', '语言', '科学', '艺术'];
const DOMAINS_CORE = ['健康', '社会', '语言', '科学', '数学', '音乐', '美术', '运动'];

function getDomainsByType(type?: string) {
  if (type === '学科核心经验') return DOMAINS_CORE;
  return DOMAINS_DEFAULT;
}

type DbClient = Awaited<ReturnType<typeof getDb>>;

async function resolveKnowledgeBase(db: DbClient, knowledgeBaseId?: number, knowledgeBaseType?: string) {
  if (knowledgeBaseId) {
    const [kb] = await db.select().from(knowledgeBases).where(eq(knowledgeBases.id, knowledgeBaseId));
    return kb || null;
  }
  if (knowledgeBaseType) {
    const [kb] = await db.select().from(knowledgeBases).where(eq(knowledgeBases.type, knowledgeBaseType));
    return kb || null;
  }
  return null;
}

async function classifyQuery(query: string, domains: string[]) {
  const config = new Config();
  const client = new LLMClient(config);
  const systemPrompt = `你是一位幼儿教育评价专家。请根据用户描述判断所属年龄段和发展领域。\n\n要求：\n1) 只能输出JSON格式：{\"ageGroup\":\"3-4岁\",\"domain\":\"健康\"}\n2) ageGroup 必须从 ${AGE_GROUPS.join('、')} 选择\n3) domain 必须从 ${domains.join('、')} 选择\n4) 不要输出任何多余文本`;
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: query },
  ];

  const response = await client.invoke(messages, {
    temperature: 0,
    thinking: 'disabled',
  });

  const raw = response.content?.trim() ?? '';
  try {
    return JSON.parse(raw);
  } catch (error) {
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (e) {
        return null;
      }
    }
    return null;
  }
}

type ClassificationResult = {
  ageGroup?: string;
  domain?: string;
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, knowledgeBaseId, knowledgeBaseType, knowledgeBase } = body ?? {};

    if (!query || !query.trim()) {
      return NextResponse.json({ error: '查询内容不能为空' }, { status: 400 });
    }

    console.log('收到查询请求:', query);

    let kbId = knowledgeBaseId ? Number(knowledgeBaseId) : undefined;
    if (kbId !== undefined && Number.isNaN(kbId)) {
      kbId = undefined;
    }
    const kbTypeInput = knowledgeBaseType || knowledgeBase;
    const localBase = resolveLocalKnowledgeBase(kbId, kbTypeInput);
    const useSubjectCore = kbTypeInput === '学科核心经验' || kbId === -2;

    const buildLocalResponse = async () => {
      if (!localBase) {
        return NextResponse.json({
          success: true,
          query,
          ageGroup: null,
          domain: null,
          items: [],
          count: 0,
          matchMode: 'fallback',
        });
      }

      const domains = getDomainsByType(kbTypeInput);
      let ageGroup: string | null = null;
      let domain: string | null = null;
      let matchMode: 'llm' | 'fallback' = 'llm';

      let classification: ClassificationResult | null = null;
      try {
        classification = await classifyQuery(query, domains);
      } catch (error) {
        console.error('LLM 分类失败，回退关键词匹配:', error);
        matchMode = 'fallback';
      }
      const classifiedAge = classification?.ageGroup;
      const classifiedDomain = classification?.domain;
      if (
        classifiedAge &&
        classifiedDomain &&
        AGE_GROUPS.includes(classifiedAge) &&
        domains.includes(classifiedDomain)
      ) {
        ageGroup = classifiedAge;
        domain = classifiedDomain;
      } else {
        matchMode = 'fallback';
      }

      const localItems = mapGuideDomainToKnowledgeItems(localBase.records, localBase.id);
      let items: QueryKnowledgeItem[] = [];

      if (ageGroup && domain) {
        items = localItems.filter((item) => item.ageGroup === ageGroup && item.domain === domain);
        const strict = items.filter(
          (item) => item.title.includes(query) || item.content.includes(query)
        );
        items = (strict.length > 0 ? strict : items).sort(
          (a, b) => (a.level ?? 0) - (b.level ?? 0)
        );
      }

      if (items.length === 0) {
        matchMode = 'fallback';
        items = localItems
          .filter((item) => item.title.includes(query) || item.content.includes(query))
          .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
      }

      if (items.length === 0) {
        const ranked = rankBySimilarity(query, localItems, 3);
        items = ranked.map((match) => match.item);
        if (!ageGroup && items[0]?.ageGroup) ageGroup = items[0].ageGroup;
        if (!domain && items[0]?.domain) domain = items[0].domain;
      }

      const topItems = items.slice(0, 3);
      return NextResponse.json({
        success: true,
        query,
        ageGroup,
        domain,
        items: topItems,
        count: topItems.length,
        matchMode,
      });
    };

    if (localBase) {
      try {
        return await buildLocalResponse();
      } catch (error) {
        console.error('本地知识库查询失败:', error);
        return NextResponse.json({
          success: true,
          query,
          ageGroup: null,
          domain: null,
          items: [],
          count: 0,
          matchMode: 'fallback',
        });
      }
    }

    if (useSubjectCore) {
      const coreItems = loadSubjectCoreExperienceItems();
      const domains = getDomainsByType(kbTypeInput);
      let ageGroup: string | null = null;
      let domain: string | null = null;
      let matchMode: 'llm' | 'fallback' = 'llm';

      let classification: ClassificationResult | null = null;
      try {
        classification = await classifyQuery(query, domains);
      } catch (error) {
        console.error('LLM 分类失败，回退关键词匹配:', error);
        matchMode = 'fallback';
      }
      const classifiedAge = classification?.ageGroup;
      const classifiedDomain = classification?.domain;
      if (
        classifiedAge &&
        classifiedDomain &&
        AGE_GROUPS.includes(classifiedAge) &&
        domains.includes(classifiedDomain)
      ) {
        ageGroup = classifiedAge;
        domain = classifiedDomain;
      } else {
        matchMode = 'fallback';
      }

      let items: QueryKnowledgeItem[] = [];
      if (ageGroup && domain) {
        items = coreItems.filter((item) => item.ageGroup === ageGroup && item.domain === domain);
        const strict = items.filter(
          (item) => item.title.includes(query) || item.content.includes(query)
        );
        items = (strict.length > 0 ? strict : items).sort(
          (a, b) => (a.level ?? 0) - (b.level ?? 0)
        );
      }

      if (items.length === 0) {
        matchMode = 'fallback';
        items = coreItems
          .filter((item) => item.title.includes(query) || item.content.includes(query))
          .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
      }

      if (items.length === 0) {
        const ranked = rankBySimilarity(query, coreItems, 3);
        items = ranked.map((match) => match.item);
        if (!ageGroup && items[0]?.ageGroup) ageGroup = items[0].ageGroup;
        if (!domain && items[0]?.domain) domain = items[0].domain;
      }

      const topItems = items.slice(0, 3);
      return NextResponse.json({
        success: true,
        query,
        ageGroup,
        domain,
        items: topItems,
        count: topItems.length,
        matchMode,
      });
    }

    try {
      await ensureDatabaseInitialized();

      const db = await getDb();
      console.log('数据库连接成功');

      const kb = await resolveKnowledgeBase(db, kbId, kbTypeInput);
      const resolvedKbId = kbId ?? kb?.id;
      const domains = getDomainsByType(kb?.type ?? kbTypeInput);

    let ageGroup: string | null = null;
    let domain: string | null = null;
    let matchMode: 'llm' | 'fallback' = 'llm';

    let classification: ClassificationResult | null = null;
    try {
      classification = await classifyQuery(query, domains);
    } catch (error) {
      console.error('LLM 分类失败，回退关键词匹配:', error);
      matchMode = 'fallback';
    }
    const classifiedAge = classification?.ageGroup;
    const classifiedDomain = classification?.domain;
    if (
      classifiedAge &&
      classifiedDomain &&
      AGE_GROUPS.includes(classifiedAge) &&
      domains.includes(classifiedDomain)
    ) {
      ageGroup = classifiedAge;
      domain = classifiedDomain;
    } else {
      matchMode = 'fallback';
    }

    const searchPattern = `%${query}%`;
    let items: Array<typeof knowledgeItems.$inferSelect> = [];

    if (ageGroup && domain) {
      const conditions = [
        eq(knowledgeItems.isDeleted, false),
        eq(knowledgeItems.ageGroup, ageGroup),
        eq(knowledgeItems.domain, domain),
        sql`(
          ${knowledgeItems.title} ILIKE ${searchPattern} OR
          ${knowledgeItems.content} ILIKE ${searchPattern}
        )`,
      ];

      if (resolvedKbId) {
        conditions.push(eq(knowledgeItems.knowledgeBaseId, resolvedKbId));
      }

      items = await db
        .select()
        .from(knowledgeItems)
        .where(and(...conditions))
        .orderBy(knowledgeItems.level, knowledgeItems.id)
        .limit(3);

      if (items.length === 0) {
        const fallbackConditions = [
          eq(knowledgeItems.isDeleted, false),
          eq(knowledgeItems.ageGroup, ageGroup),
          eq(knowledgeItems.domain, domain),
        ];
        if (resolvedKbId) {
          fallbackConditions.push(eq(knowledgeItems.knowledgeBaseId, resolvedKbId));
        }
        items = await db
          .select()
          .from(knowledgeItems)
          .where(and(...fallbackConditions))
          .orderBy(knowledgeItems.level, knowledgeItems.id)
          .limit(3);
      }
    }

    if (items.length === 0) {
      matchMode = 'fallback';
      const conditions = [
        eq(knowledgeItems.isDeleted, false),
        sql`(
          ${knowledgeItems.title} ILIKE ${searchPattern} OR
          ${knowledgeItems.content} ILIKE ${searchPattern}
        )`,
      ];
      if (resolvedKbId) {
        conditions.push(eq(knowledgeItems.knowledgeBaseId, resolvedKbId));
      }
      items = await db
        .select()
        .from(knowledgeItems)
        .where(and(...conditions))
        .orderBy(knowledgeItems.level, knowledgeItems.id)
        .limit(3);
    }

      return NextResponse.json({
        success: true,
        query,
        ageGroup,
        domain,
        items,
        count: items.length,
        matchMode,
      });
    } catch (error) {
      console.error('数据库查询失败，回退本地知识库:', error);
      return await buildLocalResponse();
    }
  } catch (error) {
    console.error('查询失败:', error);
    return NextResponse.json(
      {
        error: '查询失败',
        details: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
