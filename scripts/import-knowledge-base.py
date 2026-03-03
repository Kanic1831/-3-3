#!/usr/bin/env python3
"""
知识库导入脚本 v3
解析DOCX文件表格并生成JSON，通过API导入
"""

import sys
import os
import json
from docx import Document

# 知识库ID
KNOWLEDGE_BASE_ID = 1

# 目标水平到年龄段的映射
LEVEL_TO_AGE = {
    '目标水平一': '3-4岁',
    '目标水平二': '3-4岁',
    '目标水平三': '4-5岁',
    '目标水平四': '5-6岁',
    '目标水平五': '5-6岁',
}

def parse_table(table, domain):
    """
    解析单个表格，提取知识条目
    """
    items = []
    
    if len(table.rows) < 3:
        return items
    
    # 表头行：获取一级目标名称
    header_row = table.rows[0]
    primary_goal = None
    for cell in header_row.cells:
        text = cell.text.strip()
        if text and text != '一级目标':
            primary_goal = text
            break
    
    if not primary_goal:
        return items
    
    # 第二行：目标水平
    level_row = table.rows[1]
    levels = [cell.text.strip() for cell in level_row.cells]
    
    # 第三行：典型表现
    content_row = table.rows[2]
    contents = [cell.text.strip() for cell in content_row.cells]
    
    # 提取每个水平的内容
    for i, (level, content) in enumerate(zip(levels, contents)):
        # 跳过前两列（通常是空的）
        if i < 2:
            continue
        
        # 确定年龄段
        age_group = LEVEL_TO_AGE.get(level, '未知')
        
        # 跳过空内容或占位符
        if not content or content == level:
            continue
        
        # 构建标题
        title = f"{primary_goal} - {level}"
        
        items.append({
            'knowledgeBaseId': KNOWLEDGE_BASE_ID,
            'ageGroup': age_group,
            'domain': domain,
            'title': title,
            'content': content,
            'level': i - 1,
        })
    
    return items

def parse_docx(file_path, domain):
    """
    解析DOCX文件，提取所有表格中的知识条目
    """
    doc = Document(file_path)
    all_items = []
    
    # 从表格中提取
    for table_idx, table in enumerate(doc.tables):
        items = parse_table(table, domain)
        all_items.extend(items)
        print(f"  表格 {table_idx + 1}: 提取 {len(items)} 条")
    
    return all_items

def main():
    """主函数"""
    # 文件列表
    files = [
        ('assets/语言领域目标细化.docx', '语言'),
        ('assets/健康领域目标细化.docx', '健康'),
        ('assets/科学领域目标细化.docx', '科学'),
        ('assets/艺术领域目标细化.docx', '艺术'),
        ('assets/社会领域目标细化.docx', '社会'),
    ]
    
    all_items = []
    
    # 解析每个文件
    for file_path, domain in files:
        print(f"\n{'='*60}")
        print(f"📖 处理文件: {file_path}")
        print(f"   领域: {domain}")
        print('='*60)
        
        try:
            items = parse_docx(file_path, domain)
            all_items.extend(items)
            print(f"  累计提取: {len(all_items)} 条")
        except Exception as e:
            print(f"  ❌ 处理失败: {e}")
            import traceback
            traceback.print_exc()
            continue
    
    # 保存到JSON文件
    output_file = 'scripts/knowledge-items.json'
    print(f"\n{'='*60}")
    print(f"💾 保存到: {output_file}")
    print(f"   总条目数: {len(all_items)}")
    print('='*60)
    
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(all_items, f, ensure_ascii=False, indent=2)
    
    print(f"\n✨ JSON文件已生成！")
    print(f"\n📝 下一步操作：")
    print(f"   1. 导入到数据库:")
    print(f"      curl -X POST http://localhost:5000/api/knowledge-base/import \\")
    print(f"           -H 'Content-Type: application/json' \\")
    print(f"           -d @scripts/knowledge-items.json")
    print(f"\n   2. 更新 embedding 向量:")
    print(f"      curl -X POST http://localhost:5000/api/rag/update-embeddings \\")
    print(f"           -H 'Content-Type: application/json' \\")
    print(f"           -d '{{\"knowledgeBaseId\": {KNOWLEDGE_BASE_ID}}}'")

if __name__ == '__main__':
    main()
