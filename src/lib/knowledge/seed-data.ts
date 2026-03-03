import guideDomainData from '@/data/3-6岁儿童学习与发展指南.json';
import qinliDomainData from '@/data/亲历课程目标体系.json';
import subjectCoreData from '@/data/学科领域核心经验.json';

export interface KnowledgeBaseSeed {
  name: string;
  description: string;
  type: '3-6指南' | '亲历课程' | '学科核心经验';
}

export interface SeedKnowledgeItem {
  ageGroup: string;
  domain: string;
  title: string;
  content: string;
  level: number | null;
}

type RawSeedItem = {
  ageGroup?: unknown;
  domain?: unknown;
  title?: unknown;
  content?: unknown;
  level?: unknown;
};

export const KNOWLEDGE_BASE_SEEDS: KnowledgeBaseSeed[] = [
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

function normalizeLevel(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeSeedItems(items: RawSeedItem[]): SeedKnowledgeItem[] {
  return items
    .map((item) => {
      const ageGroup = String(item.ageGroup ?? '').trim();
      const domain = String(item.domain ?? '').trim();
      const title = String(item.title ?? '').trim();
      const content = String(item.content ?? '').trim();
      if (!ageGroup || !domain || !title || !content) return null;
      return {
        ageGroup,
        domain,
        title,
        content,
        level: normalizeLevel(item.level),
      };
    })
    .filter((item): item is SeedKnowledgeItem => Boolean(item));
}

export function getSeedItemsByType(type: KnowledgeBaseSeed['type']): SeedKnowledgeItem[] {
  if (type === '3-6指南') return normalizeSeedItems(guideDomainData as RawSeedItem[]);
  if (type === '亲历课程') return normalizeSeedItems(qinliDomainData as RawSeedItem[]);
  return normalizeSeedItems(subjectCoreData as RawSeedItem[]);
}
