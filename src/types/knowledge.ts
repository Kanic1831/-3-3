export interface KnowledgeItem {
  id: number;
  knowledgeBaseId: number;
  ageGroup: string;
  domain: string;
  title: string;
  content: string;
  level?: number | null;
  primaryField?: string | null;
  secondaryField?: string | null;
  source?: {
    file?: string;
    group?: string;
    section?: string;
  } | null;
}

export interface KnowledgeQueryFreeResponse {
  success: boolean;
  query: string;
  ageGroup: string | null;
  domain: string | null;
  items: KnowledgeItem[];
  count: number;
  matchMode: 'llm' | 'fallback';
}

export interface KnowledgeQueryHierarchyResponse {
  success: boolean;
  items: KnowledgeItem[];
  count: number;
}
