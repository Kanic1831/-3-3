import { eq, and, SQL } from 'drizzle-orm';
import { getDb } from 'coze-coding-dev-sdk';
import { knowledgeItems } from '@/storage/database';
import { embeddingService } from './embeddingService';

export interface RAGChunk {
  id: number;
  title: string;
  content: string;
  ageGroup: string;
  domain: string;
  score: number;
}

export class RAGService {
  /**
   * 语义搜索知识库
   * @param query 查询文本
   * @param topK 返回前K个结果，默认5
   * @param filters 可选的筛选条件
   */
  async search(
    query: string,
    topK: number = 5,
    filters?: {
      ageGroup?: string;
      domain?: string;
      knowledgeBaseId?: number;
    }
  ): Promise<RAGChunk[]> {
    try {
      // 1. 生成查询的embedding
      const queryEmbedding = await embeddingService.embed(query);

      // 2. 从数据库获取所有知识项
      const db = await getDb();
      const conditions: SQL[] = [];

      // 添加筛选条件
      if (filters?.ageGroup) {
        conditions.push(eq(knowledgeItems.ageGroup, filters.ageGroup));
      }
      if (filters?.domain) {
        conditions.push(eq(knowledgeItems.domain, filters.domain));
      }
      if (filters?.knowledgeBaseId) {
        conditions.push(eq(knowledgeItems.knowledgeBaseId, filters.knowledgeBaseId));
      }

      conditions.push(eq(knowledgeItems.isDeleted, false));

      const items = await db
        .select()
        .from(knowledgeItems)
        .where(and(...conditions));

      // 3. 计算相似度
      const results: RAGChunk[] = [];

      for (const item of items) {
        const itemEmbedding = embeddingService.parseEmbedding(item.embedding);

        if (itemEmbedding) {
          const score = embeddingService.cosineSimilarity(queryEmbedding, itemEmbedding);

          // 只保留相似度大于0.3的结果
          if (score > 0.3) {
            results.push({
              id: item.id,
              title: item.title,
              content: item.content,
              ageGroup: item.ageGroup,
              domain: item.domain,
              score,
            });
          }
        }
      }

      // 4. 按相似度排序并返回Top-K
      results.sort((a, b) => b.score - a.score);
      return results.slice(0, topK);
    } catch (error) {
      console.error('RAG search failed:', error);
      throw new Error('语义搜索失败');
    }
  }

  /**
   * 批量更新知识库的embedding
   */
  async updateEmbeddings(knowledgeBaseId?: number): Promise<{ updated: number; failed: number }> {
    try {
      const db = await getDb();
      const conditions: SQL[] = [eq(knowledgeItems.isDeleted, false)];

      if (knowledgeBaseId) {
        conditions.push(eq(knowledgeItems.knowledgeBaseId, knowledgeBaseId));
      }

      const items = await db
        .select()
        .from(knowledgeItems)
        .where(and(...conditions));

      let updated = 0;
      let failed = 0;

      // 批量处理，每批10个
      const batchSize = 10;
      for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);

        // 生成embeddings
        const texts = batch.map(item => `${item.title}\n${item.content}`);
        const embeddings = await embeddingService.embedBatch(texts);

        // 更新数据库
        for (let j = 0; j < batch.length; j++) {
          try {
            const item = batch[j];
            const embedding = embeddingService.stringifyEmbedding(embeddings[j]);

            await db
              .update(knowledgeItems)
              .set({ embedding, updatedAt: new Date() })
              .where(eq(knowledgeItems.id, item.id));

            updated++;
          } catch (e) {
            console.error(`Failed to update embedding for item ${batch[j].id}:`, e);
            failed++;
          }
        }
      }

      return { updated, failed };
    } catch (error) {
      console.error('Failed to update embeddings:', error);
      throw new Error('更新embedding失败');
    }
  }

  /**
   * 生成RAG上下文
   * 将检索到的内容格式化为LLM可用的上下文
   */
  generateContext(chunks: RAGChunk[]): string {
    if (chunks.length === 0) {
      return '未找到相关的发展目标依据。';
    }

    let context = '参考《3-6岁儿童学习与发展指南》相关内容：\n\n';

    chunks.forEach((chunk, index) => {
      context += `${index + 1}. 【${chunk.ageGroup} · ${chunk.domain}】${chunk.title}\n`;
      context += `   ${chunk.content}\n\n`;
    });

    return context;
  }
}

// 单例导出
export const ragService = new RAGService();
