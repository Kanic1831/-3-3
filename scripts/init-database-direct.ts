#!/usr/bin/env tsx

import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import { knowledgeBases, knowledgeItems } from '../src/storage/database/shared/schema';
import { eq, and } from 'drizzle-orm';
import { KNOWLEDGE_BASE_SEEDS, getSeedItemsByType } from '../src/lib/knowledge/seed-data';

interface SeedKnowledgeItem {
  ageGroup: string;
  domain: string;
  title: string;
  content: string;
  level: number | null;
}

async function main() {
  console.log('🚀 开始直接数据库初始化...');
  
  const dbUrl = process.env.DATABASE_URL || process.env.PGDATABASE_URL;
if (!dbUrl) {
  throw new Error('DATABASE_URL 或 PGDATABASE_URL 环境变量未设置');
}
  
  console.log('📡 连接数据库...');
  
  const client = new Client({
    connectionString: dbUrl,
  });
  
  await client.connect();
  const db = drizzle(client);
  
  try {
    // 步骤 1: 初始化知识库
    console.log('\n📚 步骤 1: 初始化知识库...');

    for (const seed of KNOWLEDGE_BASE_SEEDS) {
      const existing = await db
        .select()
        .from(knowledgeBases)
        .where(eq(knowledgeBases.type, seed.type));

      if (existing && existing.length > 0) continue;

      await db.insert(knowledgeBases).values({
        name: seed.name,
        description: seed.description,
        type: seed.type,
        isDeleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    
    // 步骤 2: 导入知识条目
    console.log('\n📖 步骤 2: 导入知识条目...');
    
    let totalImported = 0;
    let totalSkipped = 0;
    let totalFailed = 0;

    for (const seed of KNOWLEDGE_BASE_SEEDS) {
      const [kb] = await db
        .select()
        .from(knowledgeBases)
        .where(eq(knowledgeBases.type, seed.type))
        .limit(1);

      if (!kb) {
        console.warn(`⚠️ 找不到知识库: ${seed.type}`);
        continue;
      }

      const items: SeedKnowledgeItem[] = getSeedItemsByType(seed.type);
      console.log(`\n📦 ${seed.name} (${seed.type})：${items.length} 条`);

      for (const item of items) {
        try {
          const existing = await db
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
          
          if (existing.length > 0) {
            totalSkipped++;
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
          
          totalImported++;
        } catch (e) {
          console.error(`   ❌ 导入失败: ${item.title}`, e);
          totalFailed++;
        }
      }
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 导入汇总:');
    console.log(`   ✅ 成功导入: ${totalImported} 条`);
    console.log(`   ⏭️  已存在跳过: ${totalSkipped} 条`);
    console.log(`   ❌ 失败: ${totalFailed} 条`);
    console.log('='.repeat(50));
    
    console.log('\n✅ 数据库初始化完成！');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ 数据库初始化失败:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
