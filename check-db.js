const { Client } = require('pg');

async function check() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL
  });
  
  await client.connect();
  
  // 查询 knowledge_items 总数
  const result = await client.query('SELECT COUNT(*) FROM knowledge_items WHERE is_deleted = false');
  console.log('knowledge_items 总数:', result.rows[0].count);
  
  // 查询前5条
  const items = await client.query('SELECT id, title, age_group, domain FROM knowledge_items WHERE is_deleted = false LIMIT 5');
  console.log('\n前5条记录:');
  console.log(items.rows);
  
  await client.end();
}

check().catch(console.error);
