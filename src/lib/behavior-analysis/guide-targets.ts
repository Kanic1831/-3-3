import guideTargets from '@/data/3-6岁儿童学习与发展指南.json';

export interface GuideTargetRecord {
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

export const guideTargetRecords = guideTargets as GuideTargetRecord[];
