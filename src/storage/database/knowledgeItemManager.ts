import { eq, and, SQL } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { knowledgeItems, insertKnowledgeItemSchema, updateKnowledgeItemSchema } from "./shared/schema";
import type { KnowledgeItem, InsertKnowledgeItem, UpdateKnowledgeItem } from "./shared/schema";

export class KnowledgeItemManager {
  async createKnowledgeItem(data: InsertKnowledgeItem): Promise<KnowledgeItem> {
    const db = await getDb();
    const validated = insertKnowledgeItemSchema.parse(data);
    const [item] = await db.insert(knowledgeItems).values(validated).returning();
    return item;
  }

  async getKnowledgeItemById(id: number): Promise<KnowledgeItem | null> {
    const db = await getDb();
    const [item] = await db
      .select()
      .from(knowledgeItems)
      .where(and(eq(knowledgeItems.id, id), eq(knowledgeItems.isDeleted, false)));
    return item || null;
  }

  async getKnowledgeItems(options: {
    knowledgeBaseId?: number;
    ageGroup?: string;
    domain?: string;
    includeDeleted?: boolean;
  } = {}): Promise<KnowledgeItem[]> {
    const { knowledgeBaseId, ageGroup, domain, includeDeleted = false } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (!includeDeleted) {
      conditions.push(eq(knowledgeItems.isDeleted, false));
    }
    if (knowledgeBaseId !== undefined) {
      conditions.push(eq(knowledgeItems.knowledgeBaseId, knowledgeBaseId));
    }
    if (ageGroup !== undefined) {
      conditions.push(eq(knowledgeItems.ageGroup, ageGroup));
    }
    if (domain !== undefined) {
      conditions.push(eq(knowledgeItems.domain, domain));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(knowledgeItems)
        .where(and(...conditions))
        .orderBy(knowledgeItems.level, knowledgeItems.id);
    }

    return db.select().from(knowledgeItems).orderBy(knowledgeItems.level, knowledgeItems.id);
  }

  async getDomainsByKnowledgeBase(knowledgeBaseId: number): Promise<string[]> {
    const db = await getDb();
    const items = await db
      .select({ domain: knowledgeItems.domain })
      .from(knowledgeItems)
      .where(
        and(
          eq(knowledgeItems.knowledgeBaseId, knowledgeBaseId),
          eq(knowledgeItems.isDeleted, false)
        )
      );
    
    // 去重并返回
    const domains = new Set(items.map(item => item.domain));
    return Array.from(domains);
  }

  async updateKnowledgeItem(id: number, data: UpdateKnowledgeItem): Promise<KnowledgeItem | null> {
    const db = await getDb();
    const validated = updateKnowledgeItemSchema.parse(data);
    const [item] = await db
      .update(knowledgeItems)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(knowledgeItems.id, id))
      .returning();
    return item || null;
  }

  async deleteKnowledgeItem(id: number): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .update(knowledgeItems)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(knowledgeItems.id, id));
    return (result.rowCount ?? 0) > 0;
  }
}

export const knowledgeItemManager = new KnowledgeItemManager();
