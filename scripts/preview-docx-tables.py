#!/usr/bin/env python3
"""预览DOCX文件表格内容"""

from docx import Document

files = [
    'assets/语言领域目标细化.docx',
    'assets/健康领域目标细化.docx',
    'assets/科学领域目标细化.docx',
    'assets/艺术领域目标细化.docx',
    'assets/社会领域目标细化.docx',
]

for file_path in files:
    print(f"\n{'='*80}")
    print(f"文件: {file_path}")
    print('='*80)
    
    try:
        doc = Document(file_path)

        # 打印段落
        if doc.paragraphs:
            print("\n【段落内容】")
            for i, para in enumerate(doc.paragraphs[:10]):
                text = para.text.strip()
                if text:
                    print(f"  {i+1:2d}: {text}")

        # 打印表格
        if doc.tables:
            print(f"\n【表格内容 - 共 {len(doc.tables)} 个表格】")
            for table_idx, table in enumerate(doc.tables[:3]):  # 只看前3个表格
                print(f"\n  表格 {table_idx + 1}:")
                print(f"  行数: {len(table.rows)}, 列数: {len(table.columns)}")
                
                # 打印表头
                if table.rows:
                    print("  表头:")
                    headers = [cell.text.strip() for cell in table.rows[0].cells]
                    print(f"    {headers}")
                
                # 打印前5行数据
                print("  前5行数据:")
                for row_idx, row in enumerate(table.rows[1:6]):  # 跳过表头
                    cells = [cell.text.strip()[:50] for cell in row.cells]
                    print(f"    行{row_idx+1}: {cells}")

    except Exception as e:
        print(f"读取失败: {e}")
