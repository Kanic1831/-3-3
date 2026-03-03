import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  boolean,
  integer,
  serial,
  numeric,
  index,
} from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { z } from "zod";

// 配置 date coercion（处理前端 string → Date 转换）
const { createInsertSchema: createCoercedInsertSchema } = createSchemaFactory({
  coerce: { date: true },
});

// 用户表
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    username: varchar("username", { length: 100 }).notNull().unique(),
    password: varchar("password", { length: 255 }).notNull(),
    role: varchar("role", { length: 20 }).notNull().default("teacher"), // 'teacher' | 'admin'
    name: varchar("name", { length: 100 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    usernameIdx: index("users_username_idx").on(table.username),
  })
);

// 知识库表
export const knowledgeBases = pgTable(
  "knowledge_bases",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    description: text("description"),
    type: varchar("type", { length: 50 }).notNull(), // '3-6指南' | '亲历课程' | '学科核心经验'
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    typeIdx: index("knowledge_bases_type_idx").on(table.type),
  })
);

// 知识库内容表
export const knowledgeItems = pgTable(
  "knowledge_items",
  {
    id: serial("id").primaryKey(),
    knowledgeBaseId: integer("knowledge_base_id").notNull().references(() => knowledgeBases.id),
    ageGroup: varchar("age_group", { length: 10 }).notNull(), // '3-4岁' | '4-5岁' | '5-6岁'
    domain: varchar("domain", { length: 50 }).notNull(), // '健康' | '社会' | '语言' | '科学' | '艺术' | '数学' | '音乐' | '美术'
    title: varchar("title", { length: 200 }).notNull(),
    content: text("content").notNull(),
    level: integer("level"), // 层级，用于排序
    embedding: text("embedding"), // 向量embedding，存储为JSON数组字符串
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    knowledgeBaseIdIdx: index("knowledge_items_knowledge_base_id_idx").on(table.knowledgeBaseId),
    ageGroupIdx: index("knowledge_items_age_group_idx").on(table.ageGroup),
    domainIdx: index("knowledge_items_domain_idx").on(table.domain),
  })
);

// 案例表
export const cases = pgTable(
  "cases",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    domain: varchar("domain", { length: 50 }).notNull(), // '健康' | '社会' | '语言' | '科学' | '艺术'
    ageGroup: varchar("age_group", { length: 10 }).notNull(), // '3-4岁' | '4-5岁' | '5-6岁'
    background: text("background").notNull(), // 案例背景
    keyEvidence: text("key_evidence").notNull(), // 关键证据
    evidenceAnalysis: text("evidence_analysis").notNull(), // 证据分析
    supportStrategy: text("support_strategy").notNull(), // 支持策略
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdBy: integer("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    domainIdx: index("cases_domain_idx").on(table.domain),
    ageGroupIdx: index("cases_age_group_idx").on(table.ageGroup),
  })
);

// 用户统计表（游戏化系统）
export const userStats = pgTable(
  "user_stats",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id),
    level: integer("level").notNull().default(1), // 用户等级
    xp: integer("xp").notNull().default(0), // 经验值
    totalObservations: integer("total_observations").notNull().default(0), // 总观察次数
    totalCalibrations: integer("total_calibrations").notNull().default(0), // 总校准次数
    streakDays: integer("streak_days").notNull().default(0), // 连续使用天数
    lastActiveDate: timestamp("last_active_date"), // 最后活跃日期
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("user_stats_user_id_idx").on(table.userId),
  })
);

// 用户徽章表
export const userBadges = pgTable(
  "user_badges",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id),
    badgeType: varchar("badge_type", { length: 50 }).notNull(), // 徽章类型
    earnedAt: timestamp("earned_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("user_badges_user_id_idx").on(table.userId),
    badgeTypeIdx: index("user_badges_badge_type_idx").on(table.badgeType),
  })
);

// 观察记录表（用于追踪用户行为）
export const observations = pgTable(
  "observations",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id),
    ageGroup: varchar("age_group", { length: 10 }).notNull(),
    observationText: text("observation_text").notNull(),
    aiEvidence: text("ai_evidence"), // AI提取的证据
    calibratedEvidence: text("calibrated_evidence"), // 用户校准的证据
    domainPrediction: varchar("domain_prediction", { length: 50 }), // AI预测的领域
    confidence: numeric("confidence"), // 预测置信度
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("observations_user_id_idx").on(table.userId),
    createdAtIdx: index("observations_created_at_idx").on(table.createdAt),
  })
);

// Zod schemas for validation
export const insertUserSchema = createCoercedInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  name: true,
});

export const updateUserSchema = createCoercedInsertSchema(users)
  .pick({
    username: true,
    password: true,
    role: true,
    name: true,
  })
  .partial();

export const insertKnowledgeBaseSchema = createCoercedInsertSchema(knowledgeBases).pick({
  name: true,
  description: true,
  type: true,
});

export const updateKnowledgeBaseSchema = createCoercedInsertSchema(knowledgeBases)
  .pick({
    name: true,
    description: true,
    type: true,
  })
  .partial();

export const insertKnowledgeItemSchema = createCoercedInsertSchema(knowledgeItems).pick({
  knowledgeBaseId: true,
  ageGroup: true,
  domain: true,
  title: true,
  content: true,
  level: true,
});

export const updateKnowledgeItemSchema = createCoercedInsertSchema(knowledgeItems)
  .pick({
    knowledgeBaseId: true,
    ageGroup: true,
    domain: true,
    title: true,
    content: true,
    level: true,
  })
  .partial();

export const insertCaseSchema = createCoercedInsertSchema(cases).pick({
  title: true,
  domain: true,
  ageGroup: true,
  background: true,
  keyEvidence: true,
  evidenceAnalysis: true,
  supportStrategy: true,
  createdBy: true,
});

export const updateCaseSchema = createCoercedInsertSchema(cases)
  .pick({
    title: true,
    domain: true,
    ageGroup: true,
    background: true,
    keyEvidence: true,
    evidenceAnalysis: true,
    supportStrategy: true,
  })
  .partial();

export const insertUserStatsSchema = createCoercedInsertSchema(userStats).pick({
  userId: true,
  level: true,
  xp: true,
  totalObservations: true,
  totalCalibrations: true,
  streakDays: true,
  lastActiveDate: true,
});

export const updateUserStatsSchema = createCoercedInsertSchema(userStats)
  .pick({
    level: true,
    xp: true,
    totalObservations: true,
    totalCalibrations: true,
    streakDays: true,
    lastActiveDate: true,
  })
  .partial();

export const insertUserBadgeSchema = createCoercedInsertSchema(userBadges).pick({
  userId: true,
  badgeType: true,
});

export const insertObservationSchema = createCoercedInsertSchema(observations).pick({
  userId: true,
  ageGroup: true,
  observationText: true,
  aiEvidence: true,
  calibratedEvidence: true,
  domainPrediction: true,
  confidence: true,
});

// TypeScript types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpdateUser = z.infer<typeof updateUserSchema>;

export type KnowledgeBase = typeof knowledgeBases.$inferSelect;
export type InsertKnowledgeBase = z.infer<typeof insertKnowledgeBaseSchema>;
export type UpdateKnowledgeBase = z.infer<typeof updateKnowledgeBaseSchema>;

export type KnowledgeItem = typeof knowledgeItems.$inferSelect;
export type InsertKnowledgeItem = z.infer<typeof insertKnowledgeItemSchema>;
export type UpdateKnowledgeItem = z.infer<typeof updateKnowledgeItemSchema>;

export type Case = typeof cases.$inferSelect;
export type InsertCase = z.infer<typeof insertCaseSchema>;
export type UpdateCase = z.infer<typeof updateCaseSchema>;

export type UserStats = typeof userStats.$inferSelect;
export type InsertUserStats = z.infer<typeof insertUserStatsSchema>;
export type UpdateUserStats = z.infer<typeof updateUserStatsSchema>;

export type UserBadge = typeof userBadges.$inferSelect;
export type InsertUserBadge = z.infer<typeof insertUserBadgeSchema>;

export type Observation = typeof observations.$inferSelect;
export type InsertObservation = z.infer<typeof insertObservationSchema>;
