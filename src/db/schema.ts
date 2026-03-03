import { pgTable, serial, text, timestamp, integer, boolean, varchar } from 'drizzle-orm/pg-core';

// 用户表
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 100 }).notNull().unique(),
  password: varchar('password', { length: 255 }).notNull(),
  role: varchar('role', { length: 20 }).notNull().default('teacher'), // 'teacher' | 'admin'
  name: varchar('name', { length: 100 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// 知识库表
export const knowledgeBases = pgTable('knowledge_bases', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 200 }).notNull(),
  description: text('description'),
  type: varchar('type', { length: 50 }).notNull(), // '3-6指南' | '亲历课程' | '学科核心经验'
  isDeleted: boolean('is_deleted').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// 知识库内容表
export const knowledgeItems = pgTable('knowledge_items', {
  id: serial('id').primaryKey(),
  knowledgeBaseId: integer('knowledge_base_id').notNull().references(() => knowledgeBases.id),
  ageGroup: varchar('age_group', { length: 10 }).notNull(), // '3-4岁' | '4-5岁' | '5-6岁'
  domain: varchar('domain', { length: 50 }).notNull(), // '健康' | '社会' | '语言' | '科学' | '艺术' | '数学' | '音乐' | '美术'
  title: varchar('title', { length: 200 }).notNull(),
  content: text('content').notNull(),
  level: integer('level'), // 层级，用于排序
  isDeleted: boolean('is_deleted').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// 案例表
export const cases = pgTable('cases', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 200 }).notNull(),
  domain: varchar('domain', { length: 50 }).notNull(), // '健康' | '社会' | '语言' | '科学' | '艺术'
  ageGroup: varchar('age_group', { length: 10 }).notNull(), // '3-4岁' | '4-5岁' | '5-6岁'
  background: text('background').notNull(), // 案例背景
  keyEvidence: text('key_evidence').notNull(), // 关键证据
  evidenceAnalysis: text('evidence_analysis').notNull(), // 证据分析
  supportStrategy: text('support_strategy').notNull(), // 支持策略
  isDeleted: boolean('is_deleted').notNull().default(false),
  createdBy: integer('created_by').references(() => users.id),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
