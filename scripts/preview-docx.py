#!/usr/bin/env python3
"""预览DOCX文件内容"""

from docx import Document

files = [
    'assets/语言领域目标细化.docx',
    'assets/健康领域目标细化.docx',
    'assets/科学领域目标细化.docx',
    'assets/艺术领域目标细化.docx',
    'assets/社会领域目标细化.docx',
]

for file_path in files:
    print(f"\n{'='*60}")
    print(f"文件: {file_path}")
    print('='*60)
    
    try:
        doc = Document(file_path)
        for i, para in enumerate(doc.paragraphs[:30]):  # 只看前30行
            text = para.text.strip()
            if text:
                print(f"{i+1:3d}: {text}")
        
        print(f"\n总段落数: {len(doc.paragraphs)}")
    except Exception as e:
        print(f"读取失败: {e}")
