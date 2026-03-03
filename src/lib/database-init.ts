import { knowledgeBases, knowledgeItems } from '@/storage/database';
import { getDb } from 'coze-coding-dev-sdk';
import { eq, and } from 'drizzle-orm';
import { KNOWLEDGE_BASE_SEEDS, getSeedItemsByType } from '@/lib/knowledge/seed-data';

/**
 * 确保数据库已初始化
 * 如果数据库为空，自动创建知识库并导入数据
 */
export async function ensureDatabaseInitialized(): Promise<boolean> {
  try {
    const db = await getDb();

    // 确保知识库存在
    for (const seed of KNOWLEDGE_BASE_SEEDS) {
      const existing = await db
        .select()
        .from(knowledgeBases)
        .where(eq(knowledgeBases.type, seed.type));

      if (!existing || existing.length === 0) {
        await db.insert(knowledgeBases).values({
          name: seed.name,
          description: seed.description,
          type: seed.type,
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
        continue;
      }

      const allDeleted = existing.every((item) => item.isDeleted);
      if (allDeleted) {
        await db
          .update(knowledgeBases)
          .set({
            name: seed.name,
            description: seed.description,
            isDeleted: false,
            updatedAt: new Date(),
          })
          .where(eq(knowledgeBases.type, seed.type));
      }
    }

    let imported = 0;
    let skipped = 0;

    for (const seed of KNOWLEDGE_BASE_SEEDS) {
      const [kb] = await db
        .select()
        .from(knowledgeBases)
        .where(eq(knowledgeBases.type, seed.type))
        .limit(1);

      if (!kb) continue;

      const seedItems = getSeedItemsByType(seed.type);
      for (const item of seedItems) {
        const existingItem = await db
          .select()
          .from(knowledgeItems)
          .where(
            and(
              eq(knowledgeItems.knowledgeBaseId, kb.id),
              eq(knowledgeItems.ageGroup, item.ageGroup),
              eq(knowledgeItems.domain, item.domain),
              eq(knowledgeItems.title, item.title),
              eq(knowledgeItems.content, item.content),
              eq(knowledgeItems.isDeleted, false)
            )
          )
          .limit(1);

        if (existingItem.length > 0) {
          skipped++;
          continue;
        }

        await db.insert(knowledgeItems).values({
          knowledgeBaseId: kb.id,
          ageGroup: item.ageGroup,
          domain: item.domain,
          title: item.title,
          content: item.content,
          level: item.level ?? 1,
          embedding: null,
          isDeleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        imported++;
      }
    }

    if (imported === 0) {
      console.log('✅ 数据库已初始化，跳过');
    } else {
      console.log(`✅ 自动初始化完成，导入 ${imported} 条数据，跳过 ${skipped} 条`);
    }
    return true;
  } catch (error) {
    console.error('❌ 自动初始化失败:', error);
    return false;
  }
}
