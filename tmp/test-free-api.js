const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/knowledge-query/free',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      if (result.success) {
        console.log('✅ API调用成功!');
        console.log('查询词:', result.query);
        console.log('找到', result.count, '条结果');
      } else {
        console.log('❌ API调用失败:', result);
      }
    } catch (e) {
      console.log('Response:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ 请求错误:', error.message);
});

req.write(JSON.stringify({
  knowledgeBase: '1',
  query: '认真听'
}));

req.end();
