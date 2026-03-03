export interface RetrievalItem {
  id: string | number;
  title: string;
  content: string;
  domain: string;
  ageGroup: string;
  indicators?: string[];
  goal?: string;
  goalId?: string;
  level?: number | null;
  levelLabel?: string;
  section?: string;
  source?: {
    file?: string;
    section?: string;
    group?: string;
  } | null;
  knowledgeBaseId?: number;
}

export interface RetrievalMatch<T extends RetrievalItem = RetrievalItem> {
  item: T;
  score: number;
  bestFragment?: string;
}

const HAN_REGEX = (() => {
  try {
    return new RegExp('[^\\p{Script=Han}a-z0-9]+', 'gu');
  } catch {
    // Fallback for runtimes without full Unicode script support.
    return /[^a-z0-9\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/giu;
  }
})();

function normalizeText(text: string): string {
  return text.toLowerCase().replace(HAN_REGEX, '');
}

function toBigrams(text: string): Set<string> {
  const cleaned = normalizeText(text);
  const grams = new Set<string>();
  if (cleaned.length < 2) return grams;
  for (let i = 0; i < cleaned.length - 1; i += 1) {
    grams.add(cleaned.slice(i, i + 2));
  }
  return grams;
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = toBigrams(a);
  const setB = toBigrams(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const gram of setA) {
    if (setB.has(gram)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  if (union === 0) return 0;
  return intersection / union;
}

export function rankBySimilarity<T extends RetrievalItem>(
  query: string,
  items: T[],
  topK: number = 3
): RetrievalMatch<T>[] {
  const scored = items.map((item) => {
    const titleScore = jaccardSimilarity(query, `${item.title} ${item.goal ?? ''}`);
    const fragments = buildFragments(item);
    let bestFragment = '';
    let bestFragmentScore = 0;
    fragments.forEach((fragment) => {
      const score = jaccardSimilarity(query, fragment);
      if (score > bestFragmentScore) {
        bestFragmentScore = score;
        bestFragment = fragment;
      }
    });
    const blendedScore = Math.max(bestFragmentScore, titleScore * 0.7);
    return { item, score: blendedScore, bestFragment };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

export function pickDomainCandidates(matches: RetrievalMatch[]): { domain: string; confidence: number }[] {
  const scoreMap = new Map<string, number[]>();
  matches.forEach(({ item, score }) => {
    const list = scoreMap.get(item.domain) || [];
    list.push(score);
    scoreMap.set(item.domain, list);
  });
  const aggregated = Array.from(scoreMap.entries()).map(([domain, scores]) => ({
    domain,
    confidence: scores.reduce((a, b) => a + b, 0) / scores.length,
  }));
  aggregated.sort((a, b) => b.confidence - a.confidence);
  return aggregated.slice(0, 3);
}

export function buildSnippet(text: string, limit: number = 120): string {
  if (!text) return '';
  if (text.length <= limit) return text;
  return `${text.slice(0, limit).trim()}…`;
}

export function extractObservationItems(content: string, maxItems: number = 5): string[] {
  const items: string[] = [];
  if (!content) return items;
  const parts = content
    .replace(/•/g, '·')
    .split(/·|\n|；|。/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const part of parts) {
    if (!items.includes(part)) items.push(part);
    if (items.length >= maxItems) break;
  }
  return items;
}

export function buildFragments(item: RetrievalItem, maxFragments: number = 8): string[] {
  const fragments: string[] = [];
  if (item.indicators?.length) {
    item.indicators.forEach((indicator) => {
      if (indicator && fragments.length < maxFragments) fragments.push(indicator);
    });
  }

  if (fragments.length < maxFragments && item.content) {
    const extra = extractObservationItems(item.content, maxFragments - fragments.length);
    extra.forEach((part) => {
      if (part && !fragments.includes(part)) fragments.push(part);
    });
  }

  if (!fragments.length && item.content) {
    fragments.push(item.content);
  }

  return fragments;
}
