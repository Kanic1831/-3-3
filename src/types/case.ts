export interface CaseItem {
  id: number;
  title: string;
  domain: string;
  ageGroup: string;
  background: string;
  keyEvidence: string;
  evidenceAnalysis: string;
  supportStrategy: string;
}

export interface CaseQueryResponse {
  cases: CaseItem[];
}
