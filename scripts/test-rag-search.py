#!/usr/bin/env python3
"""
测试RAG语义搜索
"""

import requests
import json

API_URL = "http://localhost:5000/api/rag/search"

test_queries = [
    "幼儿喜欢听故事",
    "能主动与人打招呼",
    "能辨别颜色和形状",
    "愿意和小朋友一起玩",
    "能画出简单的图形",
]

print("=" * 80)
print("测试RAG语义搜索功能")
print("=" * 80)

for i, query in enumerate(test_queries, 1):
    print(f"\n测试 {i}: {query}")
    print("-" * 80)

    try:
        response = requests.post(
            API_URL,
            json={
                "query": query,
                "topK": 3,
            },
            headers={"Content-Type": "application/json"},
            timeout=10
        )

        if response.status_code == 200:
            data = response.json()

            if data.get("success") and data.get("results"):
                results = data["results"]
                print(f"✅ 找到 {len(results)} 条相关结果:\n")

                for idx, result in enumerate(results, 1):
                    print(f"  {idx}. 【{result.get('ageGroup')} · {result.get('domain')}】")
                    print(f"     标题: {result.get('title')}")
                    print(f"     相似度: {result.get('score', 0):.3f}")
                    content = result.get('content', '')[:100]
                    print(f"     内容: {content}...")
                    print()
            else:
                print(f"⚠️  未找到相关结果")
        else:
            print(f"❌ 请求失败: {response.status_code}")
            print(f"   响应: {response.text}")
    except Exception as e:
        print(f"❌ 请求异常: {e}")

print("\n" + "=" * 80)
print("测试完成")
print("=" * 80)
