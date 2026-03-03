import crypto from 'crypto';

export class EmbeddingService {
  private cache: Map<string, number[]> = new Map();

  private getCacheKey(text: string): string {
    return crypto.createHash('md5').update(text).digest('hex');
  }

  async embed(text: string, options?: { useCache?: boolean }): Promise<number[]> {
    const { useCache = true } = options || {};

    const cacheKey = this.getCacheKey(text);

    if (useCache && this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    // 注意：当前使用模拟实现
    // 实际使用时应该使用专门的embedding API
    // 这里我们返回一个基于文本哈希的1024维向量作为示例
    const hash = this.getCacheKey(text);
    const mockEmbedding = Array.from({ length: 1024 }, (_, i) => {
      // 使用哈希生成确定性的随机向量
      const charCode = hash.charCodeAt(i % hash.length);
      return (charCode / 255) * 2 - 1;
    });

    if (useCache) {
      this.cache.set(cacheKey, mockEmbedding);
    }

    return mockEmbedding;
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    // 批量模拟embedding
    return texts.map(text => {
      const hash = this.getCacheKey(text);
      return Array.from({ length: 1024 }, (_, i) => {
        const charCode = hash.charCodeAt(i % hash.length);
        return (charCode / 255) * 2 - 1;
      });
    });
  }

  // 计算余弦相似度
  cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    if (denominator === 0) {
      return 0;
    }

    return dotProduct / denominator;
  }

  // 解析embedding字符串为数组
  parseEmbedding(embeddingStr: string | null): number[] | null {
    if (!embeddingStr) return null;
    try {
      return JSON.parse(embeddingStr);
    } catch (e) {
      console.error('Failed to parse embedding:', e);
      return null;
    }
  }

  // 将数组转换为embedding字符串
  stringifyEmbedding(embedding: number[]): string {
    return JSON.stringify(embedding);
  }

  clearCache() {
    this.cache.clear();
  }

  getCacheSize(): number {
    return this.cache.size;
  }
}

// 单例导出
export const embeddingService = new EmbeddingService();
