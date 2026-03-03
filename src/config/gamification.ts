export const LEVEL_CONFIG = [
  { level: 1, name: '新手', xp: 0, badge: 'seedling' },
  { level: 2, name: '学徒', xp: 100, badge: 'quill' },
  { level: 3, name: '学者', xp: 300, badge: 'compass' },
  { level: 4, name: '专家', xp: 600, badge: 'lantern' },
  { level: 5, name: '大师', xp: 1000, badge: 'gem' },
  { level: 6, name: '导师', xp: 1500, badge: 'trophy' },
  { level: 7, name: '传奇', xp: 2500, badge: 'crown' },
] as const;

export const BADGE_TYPES = [
  'seedling',
  'quill',
  'compass',
  'lantern',
  'gem',
  'trophy',
  'crown',
  'first_observation',
  'streak_7',
  'streak_30',
  'calibration_master',
] as const;

export type BadgeType = typeof BADGE_TYPES[number];
