import guideDomainData from '@/data/3-6岁儿童学习与发展指南.json';
import qinliDomainData from '@/data/亲历课程目标体系.json';
import type { KnowledgeItem } from '@/types/knowledge';

export interface GuideDomainRecord {
  domain: string;
  section?: string;
  goal?: string;
  goalId?: string;
  level?: number;
  levelLabel?: string;
  ageGroup: string;
  title: string;
  content: string;
  indicators?: string[];
  source?: {
    file?: string;
    section?: string;
  };
}

export interface LocalKnowledgeBase {
  id: number;
  name: string;
  type: string;
  records: GuideDomainRecord[];
}

export const LOCAL_KNOWLEDGE_BASES: LocalKnowledgeBase[] = [
  {
    id: 0,
    name: '《3-6岁儿童学习与发展指南》',
    type: '3-6指南',
    records: guideDomainData as GuideDomainRecord[],
  },
  {
    id: -1,
    name: '《亲历课程目标体系》',
    type: '亲历课程',
    records: qinliDomainData as GuideDomainRecord[],
  },
];

export function resolveLocalKnowledgeBase(
  knowledgeBaseId?: number,
  knowledgeBaseType?: string
): LocalKnowledgeBase | null {
  if (knowledgeBaseId !== undefined) {
    return LOCAL_KNOWLEDGE_BASES.find((item) => item.id === knowledgeBaseId) ?? null;
  }
  if (knowledgeBaseType) {
    return LOCAL_KNOWLEDGE_BASES.find((item) => item.type === knowledgeBaseType) ?? null;
  }
  return null;
}

export function mapGuideDomainToKnowledgeItems(
  records: GuideDomainRecord[],
  knowledgeBaseId: number
): KnowledgeItem[] {
  return records.map((item, index) => ({
    id: index + 1,
    knowledgeBaseId,
    ageGroup: item.ageGroup,
    domain: item.domain,
    title: item.title,
    content: item.content,
    level: item.level ?? null,
  }));
}
