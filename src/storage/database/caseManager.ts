import { eq, and, SQL } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { cases, insertCaseSchema, updateCaseSchema } from "./shared/schema";
import type { Case, InsertCase, UpdateCase } from "./shared/schema";

export class CaseManager {
  async createCase(data: InsertCase): Promise<Case> {
    const db = await getDb();
    const validated = insertCaseSchema.parse(data);
    const [case_] = await db.insert(cases).values(validated).returning();
    return case_;
  }

  async getCaseById(id: number): Promise<Case | null> {
    const db = await getDb();
    const [case_] = await db
      .select()
      .from(cases)
      .where(and(eq(cases.id, id), eq(cases.isDeleted, false)));
    return case_ || null;
  }

  async getCases(options: {
    domain?: string;
    ageGroup?: string;
    createdBy?: number;
    includeDeleted?: boolean;
  } = {}): Promise<Case[]> {
    const { domain, ageGroup, createdBy, includeDeleted = false } = options;
    const db = await getDb();

    const conditions: SQL[] = [];
    if (!includeDeleted) {
      conditions.push(eq(cases.isDeleted, false));
    }
    if (domain !== undefined) {
      conditions.push(eq(cases.domain, domain));
    }
    if (ageGroup !== undefined) {
      conditions.push(eq(cases.ageGroup, ageGroup));
    }
    if (createdBy !== undefined) {
      conditions.push(eq(cases.createdBy, createdBy));
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(cases)
        .where(and(...conditions))
        .orderBy(cases.createdAt);
    }

    return db.select().from(cases).orderBy(cases.createdAt);
  }

  async updateCase(id: number, data: UpdateCase): Promise<Case | null> {
    const db = await getDb();
    const validated = updateCaseSchema.parse(data);
    const [case_] = await db
      .update(cases)
      .set({ ...validated, updatedAt: new Date() })
      .where(eq(cases.id, id))
      .returning();
    return case_ || null;
  }

  async deleteCase(id: number): Promise<boolean> {
    const db = await getDb();
    const result = await db
      .update(cases)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(cases.id, id));
    return (result.rowCount ?? 0) > 0;
  }
}

export const caseManager = new CaseManager();
