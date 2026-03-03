import { eq, and, SQL } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { knowledgeBases, insertKnowledgeBaseSchema, updateKnowledgeBaseSchema } from "./shared/schema";
import type { KnowledgeBase, InsertKnowledgeBase, UpdateKnowledgeBase } from "./shared/schema";

export class KnowledgeBaseManager {
  async createKnowledgeBase(data: InsertKnowledgeBase): Promise<KnowledgeBase> {
    const db = await getDb();
    const validated = insertKnowledgeBaseSchema.parse(data);
    const [kb] = await db.insert(knowledgeBases).values(validated).returning();
    return kb;
  }

  async getKnowledgeBaseById(id: number): Promise<KnowledgeBase | null> {
    const db = await getDb();
    const [kb] = await db
      .select()
      .from(knowledgeBases)
      .where(and(eq(knowledgeBases.id, id), eq(knowledgeBases.isDeleted, false)));
    return kb || null;
  }

  async getKnowledgeBases(options: {
    type?: string;
    includeDeleted?: boolean;
  } = {}): Promise<KnowledgeBase[]> {
    const { type, includeDeleted = false } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (!includeDeleted) {
      conditions.push(eq(knowledgeBases.isDeleted, false));
    }
    if (type !== undefined) {
      conditions.push(eq(knowledgeBases.type, type));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(knowledgeBases)
        .where(and(...conditions))
        .orderBy(knowledgeBases.id);
    }

    return db.select().from(knowledgeBases).orderBy(knowledgeBases.id);
  }

  async updateKnowledgeBase(id: number, data: UpdateKnowledgeBase): Promise<KnowledgeBase | null> {
    const db = await getDb();
    const validated = updateKnowledgeBaseSchema.parse(data);
    const [kb] = await db
      .update(knowledgeBases)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(knowledgeBases.id, id))
      .returning();
    return kb || null;
  }

  async deleteKnowledgeBase(id: number): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .update(knowledgeBases)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(knowledgeBases.id, id));
    return (result.rowCount ?? 0) > 0;
  }
}

export const knowledgeBaseManager = new KnowledgeBaseManager();
