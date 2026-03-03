export interface DomainCandidate {
  domain: string;
  confidence: number;
}

export interface EvidenceHighlight {
  text: string;
  goal?: string;
  indicator?: string;
  reason?: string;
}

export interface BehaviorMatchSource {
  knowledgeBaseId?: number;
  itemId?: string | number;
  file?: string;
  section?: string;
}

export interface BehaviorMatch {
  targetId: string;
  title: string;
  targetType: string;
  ageGroup: string;
  domain: string;
  confidence: number;
  goal?: string;
  goalId?: string;
  level?: number;
  levelLabel?: string;
  indicators?: string[];
  matchedFragment?: string;
  source?: BehaviorMatchSource;
  evidenceSnippet?: string;
  advice?: string[];
}

export interface BehaviorAnalysisResponse {
  requestId: string;
  inputText: string;
  normalizedText: string;
  lowConfidence: boolean;
  domainCandidates: DomainCandidate[];
  matches: BehaviorMatch[];
  suggestedObservationItems: string[];
  dataSource: string;
  evidenceHighlights: EvidenceHighlight[];
  notes?: string | null;
}

export interface BehaviorFeedbackResponse {
  requestId: string;
}
