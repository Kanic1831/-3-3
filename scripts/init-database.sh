#!/bin/bash

# 数据库初始化脚本
# 用途：初始化知识库数据并生成embedding向量

set -e

API_BASE_URL="${1:-http://localhost:5000}"
DATA_FILE="${2:-$(dirname "$0")/knowledge-items.json}"

echo "=========================================="
echo "幼儿园教育评价证据库 - 数据库初始化脚本"
echo "=========================================="
echo ""
echo "API 地址: $API_BASE_URL"
echo "数据文件: $DATA_FILE"
echo ""

# 检查数据文件是否存在
if [ ! -f "$DATA_FILE" ]; then
    echo "❌ 错误：数据文件不存在: $DATA_FILE"
    exit 1
fi

echo "📋 第1步：创建知识库..."
curl -s -X POST "$API_BASE_URL/api/knowledge-base/init" \
  -H "Content-Type: application/json" | python3 -m json.tool

echo ""
echo "📋 第2步：导入知识库数据..."
RESULT=$(curl -s -X POST "$API_BASE_URL/api/knowledge-base/import" \
  -H "Content-Type: application/json" \
  -d @"$DATA_FILE")

echo "$RESULT" | python3 -m json.tool

echo ""
echo "📋 第3步：生成embedding向量（可能需要几分钟）..."
curl -s -X POST "$API_BASE_URL/api/rag/update-embeddings" \
  -H "Content-Type: application/json" \
  -d '{"knowledgeBaseId": 1}' | python3 -m json.tool

echo ""
echo "✅ 初始化完成！"
echo ""
echo "验证数据："
curl -s -X POST "$API_BASE_URL/api/knowledge-query/free" \
  -H "Content-Type: application/json" \
  -d '{"query":"健康"}' | python3 -m json.tool | head -20
