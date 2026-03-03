/**
 * 数据库初始化脚本
 * 用途：初始化知识库数据并生成embedding向量
 *
 * 使用方法：
 * npx tsx scripts/init-database.ts [API_URL]
 */

const API_URL = process.argv[2] || 'http://localhost:5000';
const DATA_FILE = require('path').join(__dirname, 'knowledge-items.json');

interface InitResponse {
  success: boolean;
  message?: string;
  data?: any;
}

interface ImportResponse {
  success: boolean;
  imported: number;
  skipped: number;
  failed: number;
  total: number;
}

interface UpdateEmbeddingsResponse {
  success: boolean;
  updated: number;
  failed: number;
}

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function initKnowledgeBase(): Promise<InitResponse> {
  console.log('📋 第1步：创建知识库...');
  const response = await fetch(`${API_URL}/api/knowledge-base/init`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  const data = await response.json();
  console.log('   ', data.message || data.success ? '成功' : '失败');

  return data;
}

async function importKnowledgeData(): Promise<ImportResponse> {
  console.log('\n📋 第2步：导入知识库数据...');

  // 读取数据文件
  const fs = require('fs');
  if (!fs.existsSync(DATA_FILE)) {
    throw new Error(`数据文件不存在: ${DATA_FILE}`);
  }

  const items = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  console.log(`   找到 ${items.length} 条记录`);

  const response = await fetch(`${API_URL}/api/knowledge-base/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(items),
  });

  const data: ImportResponse = await response.json();
  console.log(`   导入: ${data.imported} 条`);
  console.log(`   跳过: ${data.skipped} 条`);
  console.log(`   失败: ${data.failed} 条`);

  return data;
}

async function updateEmbeddings(): Promise<UpdateEmbeddingsResponse> {
  console.log('\n📋 第3步：生成embedding向量（可能需要几分钟）...');

  const response = await fetch(`${API_URL}/api/rag/update-embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ knowledgeBaseId: 1 }),
  });

  const data: UpdateEmbeddingsResponse = await response.json();
  console.log(`   更新: ${data.updated} 条`);
  console.log(`   失败: ${data.failed} 条`);

  return data;
}

async function verifyData() {
  console.log('\n📋 第4步：验证数据...');

  const response = await fetch(`${API_URL}/api/knowledge-query/free`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: '健康' }),
  });

  const data = await response.json();

  if (data.success && data.count > 0) {
    console.log(`   ✅ 验证成功！找到 ${data.count} 条相关记录`);
    console.log(`   示例标题: ${data.items[0]?.title}`);
  } else {
    console.log(`   ❌ 验证失败：${data.error || '未找到数据'}`);
  }
}

async function main() {
  console.log('==========================================');
  console.log('幼儿园教育评价证据库 - 数据库初始化脚本');
  console.log('==========================================');
  console.log('');
  console.log(`API 地址: ${API_URL}`);
  console.log(`数据文件: ${DATA_FILE}`);
  console.log('');

  try {
    // Step 1: 初始化知识库
    await initKnowledgeBase();
    await sleep(1000);

    // Step 2: 导入数据
    await importKnowledgeData();
    await sleep(1000);

    // Step 3: 生成embedding
    await updateEmbeddings();
    await sleep(1000);

    // Step 4: 验证
    await verifyData();

    console.log('\n✅ 初始化完成！');
  } catch (error) {
    console.error('\n❌ 初始化失败:', error);
    process.exit(1);
  }
}

main();
