import { LLMClient, Config } from 'coze-coding-dev-sdk';
import {
  buildSnippet,
  extractObservationItems,
  jaccardSimilarity,
  pickDomainCandidates,
  rankBySimilarity,
  RetrievalItem,
} from '@/lib/behavior-retrieval';
import { guideTargetRecords } from '@/lib/behavior-analysis/guide-targets';
import type { BehaviorAnalysisResponse, EvidenceHighlight } from '@/types/behavior-analysis';

interface AnalysisInput {
  inputText: string;
  ageHint?: string;
}

const LOW_CONFIDENCE_THRESHOLD = 0.35;
const MIN_MATCH_SCORE = 0.12;

function safeParseJsonArray(input: string): unknown[] {
  try {
    const parsed = JSON.parse(input);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    const match = input.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        return Array.isArray(parsed) ? parsed : [];
      } catch (error2) {
        return [];
      }
    }
    return [];
  }
}

function isEvidenceLike(value: unknown): value is { text?: unknown; goal?: unknown; indicator?: unknown; reason?: unknown } {
  return typeof value === 'object' && value !== null;
}

function splitObservationSentences(text: string): string[] {
  if (!text) return [];
  return text
    .replace(/\r\n/g, '\n')
    .split(/[\n。！？!?；;]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

function fallbackEvidenceFromObservation(observation: string, limit: number = 3): EvidenceHighlight[] {
  const sentences = splitObservationSentences(observation);
  return sentences.slice(0, limit).map((sentence) => ({
    text: sentence,
    reason: '观察记录原句。',
  }));
}

function pickEvidenceFromObservation(
  observation: string,
  matches: Array<{
    goal?: string;
    title?: string;
    indicators?: string[];
    domain?: string;
  }>
): EvidenceHighlight[] {
  const sentences = splitObservationSentences(observation);
  if (!sentences.length || !matches.length) return [];

  const evidence: EvidenceHighlight[] = [];
  const used = new Set<string>();
  const minSimilarity = 0.12;

  matches.forEach((match) => {
    let bestSentence = '';
    let bestScore = 0;
    let bestIndicator = '';
    const targetTitle = `${match.goal || ''} ${match.title || ''}`.trim();
    sentences.forEach((sentence) => {
      const titleScore = targetTitle ? jaccardSimilarity(sentence, targetTitle) : 0;
      let indicatorScore = 0;
      let indicatorText = '';
      (match.indicators || []).forEach((indicator) => {
        const score = jaccardSimilarity(sentence, indicator);
        if (score > indicatorScore) {
          indicatorScore = score;
          indicatorText = indicator;
        }
      });
      const score = Math.max(titleScore, indicatorScore);
      if (score > bestScore) {
        bestScore = score;
        bestSentence = sentence;
        bestIndicator = indicatorText;
      }
    });

    if (bestSentence && !used.has(bestSentence)) {
      if (bestScore < minSimilarity) return;
      used.add(bestSentence);
      evidence.push({
        text: bestSentence,
        goal: match.goal || match.title,
        indicator: bestIndicator || undefined,
        reason: match.domain ? `与「${match.domain}」领域目标特征相符。` : '与目标特征相符。',
      });
    }
  });

  return evidence;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('LLM timeout')), ms);
    promise
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

function buildRetrievalItems(ageHint?: string): RetrievalItem[] {
  return guideTargetRecords
    .filter((item) => !ageHint || item.ageGroup === ageHint)
    .map((item, index) => ({
      id: item.goalId || String(index + 1),
      title: item.title,
      content: item.content,
      domain: item.domain,
      ageGroup: item.ageGroup,
      indicators: item.indicators,
      goal: item.goal,
      goalId: item.goalId,
      level: item.level,
      levelLabel: item.levelLabel,
      section: item.section,
      source: item.source,
    }));
}

export async function analyzeBehavior(input: AnalysisInput): Promise<BehaviorAnalysisResponse> {
  const { inputText, ageHint } = input;

  const retrievalItems = buildRetrievalItems(ageHint);
  const matches = rankBySimilarity(inputText, retrievalItems, 3);
  const filteredMatches = matches.filter((match) => match.score >= MIN_MATCH_SCORE);
  const effectiveMatches = filteredMatches.length ? filteredMatches : matches;
  const domainCandidates = pickDomainCandidates(effectiveMatches);
  const topScore = effectiveMatches[0]?.score ?? 0;
  const lowConfidence = topScore < LOW_CONFIDENCE_THRESHOLD;

  const suggestedObservationItems = effectiveMatches
    .flatMap((match) => extractObservationItems(match.item.content))
    .filter((item, index, arr) => arr.indexOf(item) === index)
    .slice(0, 5);

  const responseMatches = effectiveMatches.map((match) => {
    const indicators = match.item.indicators ?? extractObservationItems(match.item.content, 5);
    const matchedFragment = match.bestFragment || indicators[0] || '';
    return {
      targetId: String(match.item.id),
      title: match.item.title,
      targetType: '指南目标',
      ageGroup: match.item.ageGroup,
      domain: match.item.domain,
      confidence: Math.min(1, Math.max(0, Number(match.score.toFixed(3)))),
      goal: match.item.goal,
      goalId: match.item.goalId,
      level: match.item.level ?? undefined,
      levelLabel: match.item.levelLabel,
      indicators,
      matchedFragment,
      source: match.item.source ?? {
        knowledgeBaseId: match.item.knowledgeBaseId,
        itemId: match.item.id,
      },
      evidenceSnippet: buildSnippet(matchedFragment || match.item.content),
      advice: [],
    };
  });

  let evidenceHighlights: EvidenceHighlight[] = [];
  if (responseMatches.length) {
    try {
      const config = new Config();
      const client = new LLMClient(config);
      const compactMatches = responseMatches.slice(0, 3).map((match) => ({
        goal: match.goal || match.title,
        levelLabel: match.levelLabel,
        domain: match.domain,
        indicators: match.indicators?.slice(0, 5) ?? [],
      }));

      const systemPrompt = `你是一位幼儿教育循证分析助手，擅长从观察记录中找出“可作为证据的行为片段”。\n\n请根据输入的观察记录与候选目标，输出最多5条证据。每条证据必须是观察记录中的原句或原意片段，并指出其匹配的目标与指标。\n\n输出格式必须是JSON数组，每条结构如下：\n{\n  \"text\": \"证据片段\",\n  \"goal\": \"匹配的目标\",\n  \"indicator\": \"匹配的指标（如果有）\",\n  \"reason\": \"简短解释为什么算证据\"\n}\n如果没有明确证据，返回空数组 []。`;

      const messages = [
        { role: 'system' as const, content: systemPrompt },
        { role: 'user' as const, content: `观察记录：${inputText}\n\n候选目标：${JSON.stringify(compactMatches, null, 2)}` },
      ];

      const response = await withTimeout(
        client.invoke(messages, {
          temperature: 0.2,
          thinking: 'disabled',
        }),
        7000
      );

      evidenceHighlights = safeParseJsonArray(response.content)
        .flatMap((item) => {
          if (!isEvidenceLike(item)) return [];
          const text = String(item.text || '').trim();
          if (!text) return [];

          const parsed: EvidenceHighlight = { text };
          if (item.goal) parsed.goal = String(item.goal).trim();
          if (item.indicator) parsed.indicator = String(item.indicator).trim();
          if (item.reason) parsed.reason = String(item.reason).trim();
          return [parsed];
        })
        .filter((item) => inputText.includes(item.text));
    } catch (error) {
      console.warn('证据高亮生成失败，已降级为规则匹配:', error);
      evidenceHighlights = [];
    }
  }

  if (!evidenceHighlights.length && responseMatches.length) {
    evidenceHighlights = pickEvidenceFromObservation(
      inputText,
      responseMatches.map((match) => ({
        goal: match.goal,
        title: match.title,
        indicators: match.indicators,
        domain: match.domain,
      }))
    );
  }

  if (!evidenceHighlights.length) {
    evidenceHighlights = fallbackEvidenceFromObservation(inputText, 3);
  }

  return {
    requestId: `req-${Date.now()}`,
    inputText,
    normalizedText: inputText.replace(/\s+/g, ' ').trim(),
    lowConfidence,
    domainCandidates,
    matches: responseMatches,
    suggestedObservationItems,
    dataSource: '3-6岁儿童学习与发展指南',
    evidenceHighlights,
    notes: lowConfidence ? '系统置信度较低，请教师确认或纠正。' : null,
  };
}
