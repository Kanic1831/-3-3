'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { apiPost } from '@/lib/api-client';
import type {
  BehaviorAnalysisResponse,
  BehaviorFeedbackResponse,
  EvidenceHighlight,
  BehaviorMatch,
} from '@/types/behavior-analysis';
import { jaccardSimilarity } from '@/lib/behavior-retrieval';

const escapeHtml = (input: string) =>
  input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export default function BehaviorAnalysisPage() {
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>('4-5岁');
  const [observation, setObservation] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<BehaviorAnalysisResponse | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);

  const ageGroups = ['3-4岁', '4-5岁', '5-6岁'];

  const handleQuery = async () => {
    if (!observation.trim()) return;
    setIsAnalyzing(true);
    setFeedbackMessage(null);
    try {
      const data = await apiPost<BehaviorAnalysisResponse>('/api/behavior-analysis/query', {
        inputText: observation,
        ageHint: selectedAgeGroup,
        dataSource: 'guide-domain-goal-system',
      });
      setResult(data);
    } catch (error) {
      console.error('分析失败:', error);
      alert('分析失败，请稍后重试');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFeedback = async (action: 'confirm' | 'reject', targetId?: string) => {
    if (!result) return;
    try {
      await apiPost<BehaviorFeedbackResponse>('/api/behavior-analysis/feedback', {
        requestId: result.requestId,
        teacherId: 'teacher',
        inputText: result.inputText,
        presentedCandidates: result.matches.map((item: BehaviorMatch) => item.targetId),
        userAction: action,
        chosenTargetId: targetId,
        timestamp: new Date().toISOString(),
      });
      setFeedbackMessage(action === 'confirm' ? '已记录：匹配正确' : '已记录：不匹配');
    } catch (error) {
      console.error('反馈失败:', error);
      setFeedbackMessage('反馈失败，请稍后重试');
    }
  };

  const highlightMarkup = useMemo(() => {
    const text = observation || '';
    const highlights: string[] =
      result?.evidenceHighlights?.map((item: EvidenceHighlight) => item.text).filter(Boolean) || [];
    if (!text.trim() || highlights.length === 0) {
      return escapeHtml(text);
    }

    const ranges: Array<{ start: number; end: number }> = [];
    highlights.forEach((fragment) => {
      const needle = fragment.trim();
      if (!needle) return;
      let startIndex = 0;
      while (startIndex < text.length) {
        const found = text.indexOf(needle, startIndex);
        if (found === -1) break;
        ranges.push({ start: found, end: found + needle.length });
        startIndex = found + needle.length;
      }
    });

    if (ranges.length === 0) {
      return escapeHtml(text);
    }

    ranges.sort((a, b) => a.start - b.start);
    const merged: Array<{ start: number; end: number }> = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (!last || range.start > last.end) {
        merged.push({ ...range });
      } else {
        last.end = Math.max(last.end, range.end);
      }
    }

    let output = '';
    let cursor = 0;
    merged.forEach((range) => {
      output += escapeHtml(text.slice(cursor, range.start));
      output += `<mark class="evidence-mark">${escapeHtml(text.slice(range.start, range.end))}</mark>`;
      cursor = range.end;
    });
    output += escapeHtml(text.slice(cursor));
    return output;
  }, [observation, result?.evidenceHighlights]);

  const overallSummary = useMemo(() => {
    if (!result) return '';
    const topDomain = result.domainCandidates?.[0];
    if (!topDomain) {
      return '当前记录暂未定位到明确领域，请补充更多行为细节。';
    }
    const confidence = Math.round((topDomain.confidence || 0) * 100);
    return `当前观察更符合「${topDomain.domain}」领域的发展表现，匹配置信度约 ${confidence}%。`;
  }, [result]);

  const alignMatch = (evidenceText: string, matches: BehaviorMatch[]) => {
    if (!matches?.length || !evidenceText) return matches?.[0];
    let bestMatch = matches[0];
    let bestScore = -1;
    matches.forEach((match) => {
      const indicators = match.indicators?.join(' ') ?? '';
      const text = `${match.goal || ''} ${match.title || ''} ${indicators}`.trim();
      if (!text) return;
      const score = jaccardSimilarity(evidenceText, text);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = match;
      }
    });
    return bestMatch;
  };

  type EvidenceCard = {
    key: string;
    evidence: string;
    goal?: string;
    indicator?: string;
    reason?: string | null;
    match?: BehaviorMatch;
  };

  const evidenceCards = useMemo<EvidenceCard[]>(() => {
    if (!result) return [];
    const highlights = result.evidenceHighlights || [];
    if (highlights.length) {
      return highlights.map((item: EvidenceHighlight, index: number) => ({
        key: `${item.text}-${index}`,
        evidence: item.text,
        goal: item.goal,
        indicator: item.indicator,
        reason: item.reason,
        match: alignMatch(item.text, result.matches || []),
      }));
    }
    return [];
  }, [result]);

  const buildNextObservation = (match: BehaviorMatch | undefined, evidence: string) => {
    const suggestions: string[] = [];
    if (match?.indicators?.length) {
      match.indicators.slice(0, 3).forEach((indicator: string) => {
        suggestions.push(`观察孩子在“${indicator}”方面的持续表现与变化。`);
      });
    }
    if (!suggestions.length && evidence) {
      suggestions.push('补充记录类似情境下的重复行为，观察稳定性。');
      suggestions.push('记录行为出现的触发条件、对象与持续时间。');
    }
    return suggestions;
  };

  const buildStrategies = (match: BehaviorMatch | undefined) => {
    const strategies: string[] = [];
    if (match?.indicators?.length) {
      match.indicators.slice(0, 2).forEach((indicator: string) => {
        strategies.push(`提供与“${indicator}”相关的活动材料，支持幼儿进一步练习。`);
      });
    }
    if (!strategies.length) {
      strategies.push('在日常活动中提供结构化的互动情境，并给予正向反馈。');
      strategies.push('与家长沟通观察结果，形成一致的支持策略。');
    }
    return strategies;
  };

  useEffect(() => {
    const textarea = textareaRef.current;
    const highlight = highlightRef.current;
    if (!textarea || !highlight) return;
    const handleScroll = () => {
      highlight.scrollTop = textarea.scrollTop;
      highlight.scrollLeft = textarea.scrollLeft;
    };
    textarea.addEventListener('scroll', handleScroll);
    return () => textarea.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="analysis-shell">
      <style>{`
        :root {
          color-scheme: light;
          font-family: "Source Han Sans SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
          --analysis-bg: linear-gradient(140deg, #f6f7fb 0%, #ffffff 35%, #eef3fb 100%);
          --analysis-card: rgba(255, 255, 255, 0.86);
          --analysis-border: rgba(148, 163, 184, 0.25);
          --analysis-shadow: 0 22px 55px rgba(15, 23, 42, 0.08);
          --analysis-text: #0f172a;
          --analysis-muted: #64748b;
          --analysis-accent: #0f766e;
          --analysis-accent-soft: rgba(20, 184, 166, 0.14);
        }

        .analysis-shell {
          min-height: 100vh;
          background: var(--analysis-bg);
          color: var(--analysis-text);
        }

        .analysis-container {
          max-width: 1040px;
          margin: 0 auto;
          padding: 40px 20px 72px;
        }

        .analysis-card {
          background: var(--analysis-card);
          border: 1px solid var(--analysis-border);
          border-radius: 28px;
          box-shadow: var(--analysis-shadow);
        }

        .analysis-card-inner {
          padding: 28px;
        }

        .analysis-title {
          font-size: 28px;
          font-weight: 600;
          letter-spacing: 0.02em;
        }

        .analysis-subtitle {
          margin-top: 6px;
          font-size: 14px;
          color: var(--analysis-muted);
        }

        .analysis-label {
          font-size: 15px;
          font-weight: 600;
          color: #1f2937;
        }

        .analysis-hint {
          font-size: 13px;
          color: var(--analysis-muted);
        }

        .analysis-input,
        .analysis-select {
          width: 100%;
          border: 1px solid rgba(148, 163, 184, 0.4);
          border-radius: 18px;
          padding: 14px 16px;
          font-size: 15px;
          background: rgba(255, 255, 255, 0.9);
          transition: border 0.2s ease, box-shadow 0.2s ease;
        }

        .analysis-input:focus,
        .analysis-select:focus {
          outline: none;
          border-color: rgba(15, 118, 110, 0.45);
          box-shadow: 0 0 0 4px rgba(15, 118, 110, 0.12);
        }

        .analysis-button {
          border: none;
          border-radius: 20px;
          padding: 12px 28px;
          font-size: 15px;
          font-weight: 600;
          background: linear-gradient(135deg, #16a34a 0%, #0f766e 100%);
          color: #fff;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .analysis-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          box-shadow: none;
        }

        .analysis-button:not(:disabled):hover {
          transform: translateY(-1px);
          box-shadow: 0 12px 28px rgba(15, 118, 110, 0.25);
        }

        .analysis-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.06);
          font-size: 12px;
          color: #0f172a;
        }

        .analysis-pill-score {
          color: rgba(15, 23, 42, 0.5);
          font-variant-numeric: tabular-nums;
        }

        .analysis-section {
          margin-top: 16px;
          padding: 16px 18px;
          border-radius: 20px;
          border: 1px solid var(--analysis-border);
          background: rgba(255, 255, 255, 0.9);
        }

        .section-evidence {
          border-left: 4px solid #f59e0b;
          background: rgba(254, 243, 199, 0.4);
        }

        .section-analysis {
          border-left: 4px solid #3b82f6;
          background: rgba(219, 234, 254, 0.45);
        }

        .section-next {
          border-left: 4px solid #8b5cf6;
          background: rgba(237, 233, 254, 0.5);
        }

        .section-strategy {
          border-left: 4px solid #10b981;
          background: rgba(209, 250, 229, 0.55);
        }

        .section-label {
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #64748b;
          margin-bottom: 6px;
        }

        .evidence-mark {
          background: linear-gradient(transparent 60%, rgba(15, 118, 110, 0.2) 60%);
          color: transparent;
          border-radius: 6px;
          padding: 0 2px;
        }
      `}</style>
      <div className="analysis-container">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="analysis-title">幼儿行为循证分析</h1>
            <p className="analysis-subtitle">教师观察 → 领域定位</p>
          </div>
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-700">
            返回首页
          </Link>
        </header>

        <div className="analysis-card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleQuery();
            }}
            className="analysis-card-inner space-y-6"
          >
            <div className="space-y-3">
              <label className="analysis-label">观察描述</label>
              <div className="relative">
                <div
                  ref={highlightRef}
                  className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words rounded-[18px] border border-transparent p-4 text-base leading-7 text-transparent"
                  style={{ color: 'transparent' }}
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: highlightMarkup }}
                />
                <textarea
                  ref={textareaRef}
                  className="analysis-input text-base leading-7 text-slate-700"
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  rows={6}
                  placeholder="例如：孩子在自由活动时会推开同伴，不愿意分享玩具…"
                />
              </div>
              <div className="analysis-hint">
                提示：尽量描述具体行为、对象和情境，便于准确匹配。
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <div className="min-w-[200px] flex-1">
                <label className="analysis-label">年龄段</label>
                <select
                  className="analysis-select mt-2 text-base text-slate-700"
                  value={selectedAgeGroup}
                  onChange={(e) => setSelectedAgeGroup(e.target.value)}
                >
                  {ageGroups.map((age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="analysis-button"
                disabled={!observation.trim() || isAnalyzing}
              >
                {isAnalyzing ? '分析中…' : '生成建议'}
              </button>
            </div>
          </form>
        </div>

        {result && (
          <section className="mt-10 space-y-6">
            <div className="analysis-card">
              <div className="analysis-card-inner">
                <div className="analysis-label">整体发展评价</div>
                <div className="mt-3 text-sm text-slate-600">{overallSummary}</div>
              {result.lowConfidence && (
                  <div className="mt-3 text-sm text-amber-700">
                    {result.notes || '系统置信度较低，请教师确认或纠正。'}
                  </div>
              )}
              </div>
            </div>

            <div className="space-y-6">
              {evidenceCards.map((card: EvidenceCard, index: number) => {
                const match = card.match;
                const confidence = match?.confidence != null ? (match.confidence * 100).toFixed(0) : '—';
                const nextObservation = buildNextObservation(match, card.evidence || '');
                const strategies = buildStrategies(match);
                return (
                  <div key={card.key} className="analysis-card">
                    <div className="analysis-card-inner">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="text-xs uppercase tracking-wider text-slate-400">
                          证据 {index + 1}
                        </div>
                        <h3 className="mt-1 text-lg font-semibold text-slate-900">
                          {match?.goal || match?.title || '发展目标'}
                        </h3>
                        <div className="mt-1 text-xs text-slate-500">
                          {match?.domain ? `${match.domain} · ` : ''}{match?.ageGroup || selectedAgeGroup}
                          {match?.levelLabel ? ` · ${match.levelLabel}` : ''}
                        </div>
                      </div>
                      <div className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                        AI 置信度：{confidence}%
                      </div>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="analysis-section section-evidence">
                        <div className="section-label">关键证据</div>
                        <div className="text-sm text-slate-700">{card.evidence || '暂无证据描述'}</div>
                      </div>

                      <div className="analysis-section section-analysis">
                        <div className="section-label">深度解析</div>
                        <div className="text-sm text-slate-700">
                          {card.reason || `该行为与「${match?.domain || '目标领域'}」的发展目标特征相符。`}
                        </div>
                      </div>

                      <div className="analysis-section section-next">
                        <div className="section-label">下一步观察建议</div>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                          {nextObservation.map((item: string) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="analysis-section section-strategy">
                        <div className="section-label">教育策略</div>
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                          {strategies.map((item: string) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => handleFeedback('confirm', match?.targetId)} disabled={!match?.targetId}>
                        匹配正确
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleFeedback('reject', match?.targetId)} disabled={!match?.targetId}>
                        不正确
                      </Button>
                    </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {feedbackMessage && <div className="text-sm text-emerald-600">{feedbackMessage}</div>}
          </section>
        )}
      </div>
    </div>
  );
}
