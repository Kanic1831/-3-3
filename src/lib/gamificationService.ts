import { eq, and, SQL, desc } from 'drizzle-orm';
import { getDb } from 'coze-coding-dev-sdk';
import { userStats, userBadges, observations } from '@/storage/database';
import type {
  UserStats,
  InsertUserStats,
  UserBadge,
  InsertUserBadge,
  Observation,
  InsertObservation,
} from '@/storage/database';
import { LEVEL_CONFIG, BADGE_TYPES, type BadgeType } from '@/config/gamification';


export class GamificationService {
  /**
   * 计算当前等级和XP进度
   */
  calculateLevel(currentXp: number): { level: number; title: string; currentXp: number; nextLevelXp: number; progressPercent: number } {
    let levelInfo: (typeof LEVEL_CONFIG)[number] = LEVEL_CONFIG[0];

    for (let i = LEVEL_CONFIG.length - 1; i >= 0; i--) {
      if (currentXp >= LEVEL_CONFIG[i].xp) {
        levelInfo = LEVEL_CONFIG[i];
        break;
      }
    }

    const nextLevel = LEVEL_CONFIG.find((l) => l.level === levelInfo.level + 1);
    const nextLevelXp = nextLevel ? nextLevel.xp : levelInfo.xp;
    const progressPercent = nextLevel
      ? Math.round(((currentXp - levelInfo.xp) / (nextLevelXp - levelInfo.xp)) * 100)
      : 100;

    return {
      level: levelInfo.level,
      title: levelInfo.name,
      currentXp,
      nextLevelXp,
      progressPercent,
    };
  }

  /**
   * 添加经验值
   */
  async addXp(userId: number, amount: number): Promise<UserStats> {
    const db = await getDb();
    const [existingStats] = await db
      .select()
      .from(userStats)
      .where(eq(userStats.userId, userId));

    if (!existingStats) {
      // 如果不存在，创建用户统计
      const [newStats] = await db
        .insert(userStats)
        .values({
          userId,
          level: 1,
          xp: amount,
          totalObservations: 0,
          totalCalibrations: 0,
          streakDays: 0,
        })
        .returning();
      return newStats;
    }

    // 更新XP和等级
    const newLevelInfo = this.calculateLevel(existingStats.xp + amount);

    const [updatedStats] = await db
      .update(userStats)
      .set({
        xp: existingStats.xp + amount,
        level: newLevelInfo.level,
        updatedAt: new Date(),
      })
      .where(eq(userStats.userId, userId))
      .returning();

    // 检查是否获得新等级徽章
    if (newLevelInfo.level > existingStats.level) {
      const badgeType = LEVEL_CONFIG[newLevelInfo.level - 1].badge as BadgeType;
      await this.awardBadge(userId, badgeType);
    }

    return updatedStats;
  }

  /**
   * 记录观察
   */
  async recordObservation(data: InsertObservation & { userId: number }): Promise<Observation> {
    const db = await getDb();

    // 创建观察记录
    const [observation] = await db.insert(observations).values(data).returning();

    // 更新用户统计
    const [existingStats] = await db
      .select()
      .from(userStats)
      .where(eq(userStats.userId, data.userId));

    if (!existingStats) {
      await db.insert(userStats).values({
        userId: data.userId,
        level: 1,
        xp: 10, // 第一次观察给10XP
        totalObservations: 1,
        streakDays: 1,
        lastActiveDate: new Date(),
      });
      await this.awardBadge(data.userId, 'first_observation');
    } else {
      // 更新连续天数
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const lastActive = existingStats.lastActiveDate ? new Date(existingStats.lastActiveDate) : null;
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      let newStreakDays = existingStats.streakDays;

      if (lastActive) {
        lastActive.setHours(0, 0, 0, 0);
        if (lastActive.getTime() === yesterday.getTime()) {
          newStreakDays++;
        } else if (lastActive.getTime() < yesterday.getTime()) {
          newStreakDays = 1; // 重置连续天数
        }
      }

      await db
        .update(userStats)
        .set({
          totalObservations: existingStats.totalObservations + 1,
          streakDays: newStreakDays,
          lastActiveDate: today,
          xp: existingStats.xp + 10, // 每次观察给10XP
          updatedAt: new Date(),
        })
        .where(eq(userStats.userId, data.userId));

      // 检查连续天数徽章
      if (newStreakDays === 7) {
        await this.awardBadge(data.userId, 'streak_7');
      } else if (newStreakDays === 30) {
        await this.awardBadge(data.userId, 'streak_30');
      }
    }

    return observation;
  }

  /**
   * 颁发徽章
   */
  async awardBadge(userId: number, badgeType: BadgeType): Promise<UserBadge | null> {
    const db = await getDb();

    // 检查是否已有该徽章
    const [existing] = await db
      .select()
      .from(userBadges)
      .where(and(eq(userBadges.userId, userId), eq(userBadges.badgeType, badgeType)));

    if (existing) {
      return null; // 已有该徽章
    }

    // 颁发新徽章
    const [badge] = await db
      .insert(userBadges)
      .values({
        userId,
        badgeType,
      })
      .returning();

    return badge;
  }

  /**
   * 获取用户统计信息
   */
  async getUserStats(userId: number): Promise<UserStats | null> {
    const db = await getDb();
    const [stats] = await db
      .select()
      .from(userStats)
      .where(eq(userStats.userId, userId));

    return stats || null;
  }

  /**
   * 获取用户徽章
   */
  async getUserBadges(userId: number): Promise<UserBadge[]> {
    const db = await getDb();
    return db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userId))
      .orderBy(desc(userBadges.earnedAt));
  }

  /**
   * 获取用户详细信息（包括等级进度）
   */
  async getUserProfile(userId: number): Promise<{
    stats: UserStats | null;
    level: { level: number; title: string; currentXp: number; nextLevelXp: number; progressPercent: number };
    badges: UserBadge[];
  }> {
    const stats = await this.getUserStats(userId);
    const badges = await this.getUserBadges(userId);
    const level = stats ? this.calculateLevel(stats.xp) : this.calculateLevel(0);

    return {
      stats,
      level,
      badges,
    };
  }
}

// 单例导出
export const gamificationService = new GamificationService();
