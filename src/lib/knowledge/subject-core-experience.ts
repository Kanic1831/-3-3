import type { KnowledgeItem } from '@/types/knowledge';
import subjectCoreItems from '@/data/学科领域核心经验.json';

export function loadSubjectCoreExperienceItems(): KnowledgeItem[] {
  return subjectCoreItems as KnowledgeItem[];
}
