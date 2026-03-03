'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface KnowledgeBaseItem {
  id: number;
  name: string;
  description: string | null;
  type: string;
}

const KNOWLEDGE_TYPES = ['3-6指南', '亲历课程', '学科核心经验'];

export default function KnowledgeBaseAdminPage() {
  const [items, setItems] = useState<KnowledgeBaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState(KNOWLEDGE_TYPES[0]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editingDescription, setEditingDescription] = useState('');
  const [editingType, setEditingType] = useState('');

  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/knowledge-bases');
      const data = await response.json();
      setItems(data.items || []);
    } catch (err) {
      setError('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleCreate = async () => {
    setError(null);
    if (!name.trim() || !type) {
      setError('请填写名称和类型');
      return;
    }
    const response = await fetch('/api/admin/knowledge-bases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description, type }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || '创建失败');
      return;
    }
    setName('');
    setDescription('');
    setType(KNOWLEDGE_TYPES[0]);
    fetchItems();
  };

  const startEdit = (item: KnowledgeBaseItem) => {
    setEditingId(item.id);
    setEditingName(item.name);
    setEditingDescription(item.description || '');
    setEditingType(item.type);
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    const response = await fetch(`/api/admin/knowledge-bases/${editingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: editingName,
        description: editingDescription,
        type: editingType,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || '更新失败');
      return;
    }
    setEditingId(null);
    fetchItems();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除该知识库？')) return;
    const response = await fetch(`/api/admin/knowledge-bases/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || '删除失败');
      return;
    }
    fetchItems();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">知识库管理</h1>
        <p className="text-sm text-gray-600">维护知识库基础信息，供教师端选择。</p>
        {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>新增知识库</CardTitle>
          <CardDescription>创建新的知识库类型</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>名称</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="请输入知识库名称" />
            </div>
            <div className="space-y-2">
              <Label>类型</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue placeholder="选择类型" />
                </SelectTrigger>
                <SelectContent>
                  {KNOWLEDGE_TYPES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-3">
              <Label>描述</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <Button onClick={handleCreate}>创建知识库</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>知识库列表</CardTitle>
          <CardDescription>当前已创建的知识库</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && <div className="text-sm text-gray-600">加载中...</div>}
          {!loading && items.length === 0 && (
            <div className="text-sm text-gray-600">暂无知识库</div>
          )}

          {items.map((item) => (
            <div key={item.id} className="rounded-lg border p-4">
              {editingId === item.id ? (
                <div className="space-y-3">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>名称</Label>
                      <Input value={editingName} onChange={(e) => setEditingName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>类型</Label>
                      <Select value={editingType} onValueChange={setEditingType}>
                        <SelectTrigger>
                          <SelectValue placeholder="选择类型" />
                        </SelectTrigger>
                        <SelectContent>
                          {KNOWLEDGE_TYPES.map((typeItem) => (
                            <SelectItem key={typeItem} value={typeItem}>
                              {typeItem}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>描述</Label>
                    <Textarea value={editingDescription} onChange={(e) => setEditingDescription(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleUpdate}>保存</Button>
                    <Button variant="outline" onClick={() => setEditingId(null)}>
                      取消
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-medium">{item.name}</div>
                    <div className="text-sm text-gray-600">{item.type}</div>
                    {item.description && (
                      <div className="text-sm text-gray-500">{item.description}</div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => startEdit(item)}>
                      编辑
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(item.id)}>
                      删除
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
