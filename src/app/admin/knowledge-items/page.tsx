'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface KnowledgeBaseItem {
  id: number;
  name: string;
  type: string;
}

interface KnowledgeItem {
  id: number;
  knowledgeBaseId: number;
  ageGroup: string;
  domain: string;
  title: string;
  content: string;
  level: number | null;
}

const AGE_GROUPS = ['3-4岁', '4-5岁', '5-6岁'];
const DOMAINS_DEFAULT = ['健康', '社会', '语言', '科学', '艺术'];
const DOMAINS_CORE = ['健康', '社会', '语言', '科学', '数学', '音乐', '美术'];

export default function KnowledgeItemsAdminPage() {
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBaseItem[]>([]);
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filterKnowledgeBaseId, setFilterKnowledgeBaseId] = useState<string>('');
  const [filterAgeGroup, setFilterAgeGroup] = useState<string>('');
  const [filterDomain, setFilterDomain] = useState<string>('');

  const [formKnowledgeBaseId, setFormKnowledgeBaseId] = useState<string>('');
  const [formAgeGroup, setFormAgeGroup] = useState<string>('');
  const [formDomain, setFormDomain] = useState<string>('');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formLevel, setFormLevel] = useState('1');

  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);

  const [jsonInput, setJsonInput] = useState('');

  const fetchKnowledgeBases = async () => {
    const response = await fetch('/api/admin/knowledge-bases');
    const data = await response.json();
    setKnowledgeBases(data.items || []);
  };

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterKnowledgeBaseId) params.set('knowledgeBaseId', filterKnowledgeBaseId);
      if (filterAgeGroup) params.set('ageGroup', filterAgeGroup);
      if (filterDomain) params.set('domain', filterDomain);
      const response = await fetch(`/api/admin/knowledge-items?${params.toString()}`);
      const data = await response.json();
      setItems(data.items || []);
    } catch (err) {
      setError('加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledgeBases();
  }, []);

  useEffect(() => {
    if (!formKnowledgeBaseId && knowledgeBases.length > 0) {
      setFormKnowledgeBaseId(String(knowledgeBases[0].id));
    }
  }, [formKnowledgeBaseId, knowledgeBases]);

  const selectedKnowledgeBase = useMemo(
    () => knowledgeBases.find((kb) => kb.id === Number(formKnowledgeBaseId)),
    [knowledgeBases, formKnowledgeBaseId]
  );

  const availableDomains = selectedKnowledgeBase?.type === '学科核心经验' ? DOMAINS_CORE : DOMAINS_DEFAULT;

  useEffect(() => {
    if (formDomain && !availableDomains.includes(formDomain)) {
      setFormDomain('');
    }
  }, [availableDomains, formDomain]);

  const editingKnowledgeBase = useMemo(
    () => knowledgeBases.find((kb) => kb.id === Number(editingItem?.knowledgeBaseId)),
    [knowledgeBases, editingItem?.knowledgeBaseId]
  );

  const editingDomains = editingKnowledgeBase?.type === '学科核心经验' ? DOMAINS_CORE : DOMAINS_DEFAULT;

  const handleCreate = async () => {
    setError(null);
    if (!formKnowledgeBaseId || !formAgeGroup || !formDomain || !formTitle || !formContent) {
      setError('请填写所有必填字段');
      return;
    }
    const response = await fetch('/api/admin/knowledge-items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        knowledgeBaseId: Number(formKnowledgeBaseId),
        ageGroup: formAgeGroup,
        domain: formDomain,
        title: formTitle,
        content: formContent,
        level: Number(formLevel || 1),
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || '创建失败');
      return;
    }
    setFormTitle('');
    setFormContent('');
    setFormLevel('1');
    fetchItems();
  };

  const handleUpdate = async () => {
    if (!editingItem) return;
    const response = await fetch(`/api/admin/knowledge-items/${editingItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        knowledgeBaseId: editingItem.knowledgeBaseId,
        ageGroup: editingItem.ageGroup,
        domain: editingItem.domain,
        title: editingItem.title,
        content: editingItem.content,
        level: editingItem.level ?? 1,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || '更新失败');
      return;
    }
    setEditingItem(null);
    fetchItems();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除该条目？')) return;
    const response = await fetch(`/api/admin/knowledge-items/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || '删除失败');
      return;
    }
    fetchItems();
  };

  const handleImport = async () => {
    setError(null);
    try {
      const parsed = JSON.parse(jsonInput);
      const response = await fetch('/api/admin/knowledge-items/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error || '导入失败');
        return;
      }
      setJsonInput('');
      fetchItems();
    } catch (error) {
      setError('JSON 格式不正确');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">知识条目管理</h1>
        <p className="text-sm text-gray-600">维护各年龄段与领域条目，支持批量导入。</p>
        {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>筛选查询</CardTitle>
          <CardDescription>按知识库、年龄段、领域筛选条目</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="space-y-2">
            <Label>知识库</Label>
            <Select value={filterKnowledgeBaseId} onValueChange={setFilterKnowledgeBaseId}>
              <SelectTrigger>
                <SelectValue placeholder="请选择" />
              </SelectTrigger>
              <SelectContent>
                {knowledgeBases.map((kb) => (
                  <SelectItem key={kb.id} value={String(kb.id)}>
                    {kb.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>年龄段</Label>
            <Select value={filterAgeGroup} onValueChange={setFilterAgeGroup}>
              <SelectTrigger>
                <SelectValue placeholder="请选择" />
              </SelectTrigger>
              <SelectContent>
                {AGE_GROUPS.map((age) => (
                  <SelectItem key={age} value={age}>
                    {age}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>领域</Label>
            <Select value={filterDomain} onValueChange={setFilterDomain}>
              <SelectTrigger>
                <SelectValue placeholder="请选择" />
              </SelectTrigger>
              <SelectContent>
                {[...DOMAINS_DEFAULT, ...DOMAINS_CORE.filter((d) => !DOMAINS_DEFAULT.includes(d))].map((domain) => (
                  <SelectItem key={domain} value={domain}>
                    {domain}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={fetchItems}>查询</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>新增条目</CardTitle>
          <CardDescription>创建单条知识库内容</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>知识库</Label>
              <Select value={formKnowledgeBaseId} onValueChange={setFormKnowledgeBaseId}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择知识库" />
                </SelectTrigger>
                <SelectContent>
                  {knowledgeBases.map((kb) => (
                    <SelectItem key={kb.id} value={String(kb.id)}>
                      {kb.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>年龄段</Label>
              <Select value={formAgeGroup} onValueChange={setFormAgeGroup}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择" />
                </SelectTrigger>
                <SelectContent>
                  {AGE_GROUPS.map((age) => (
                    <SelectItem key={age} value={age}>
                      {age}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>领域</Label>
              <Select value={formDomain} onValueChange={setFormDomain}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择" />
                </SelectTrigger>
                <SelectContent>
                  {availableDomains.map((domain) => (
                    <SelectItem key={domain} value={domain}>
                      {domain}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>标题</Label>
            <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>内容</Label>
            <Textarea value={formContent} onChange={(e) => setFormContent(e.target.value)} rows={6} />
          </div>
          <div className="space-y-2">
            <Label>层级</Label>
            <Input value={formLevel} onChange={(e) => setFormLevel(e.target.value)} />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <Button onClick={handleCreate}>新增条目</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>批量导入</CardTitle>
          <CardDescription>粘贴 JSON 数组并导入</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder='[{"knowledgeBaseId":1,"ageGroup":"3-4岁","domain":"语言","title":"...","content":"...","level":1}]'
            rows={6}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
          />
          <Button variant="outline" onClick={handleImport}>
            导入 JSON
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>条目列表</CardTitle>
          <CardDescription>当前筛选结果</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && <div className="text-sm text-gray-600">加载中...</div>}
          {!loading && items.length === 0 && <div className="text-sm text-gray-600">暂无条目</div>}
          {items.map((item) => (
            <div key={item.id} className="rounded-lg border p-4">
              {editingItem && editingItem.id === item.id ? (
                <div className="space-y-3">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label>年龄段</Label>
                      <Select
                        value={editingItem.ageGroup}
                        onValueChange={(value) => setEditingItem({ ...editingItem, ageGroup: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {AGE_GROUPS.map((age) => (
                            <SelectItem key={age} value={age}>
                              {age}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>领域</Label>
                      <Select
                        value={editingItem.domain}
                        onValueChange={(value) => setEditingItem({ ...editingItem, domain: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {editingDomains.map((domain) => (
                            <SelectItem key={domain} value={domain}>
                              {domain}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>层级</Label>
                      <Input
                        value={String(editingItem.level ?? 1)}
                        onChange={(e) =>
                          setEditingItem({ ...editingItem, level: Number(e.target.value || 1) })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>标题</Label>
                    <Input
                      value={editingItem.title}
                      onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>内容</Label>
                    <Textarea
                      value={editingItem.content}
                      onChange={(e) => setEditingItem({ ...editingItem, content: e.target.value })}
                      rows={4}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleUpdate}>保存</Button>
                    <Button variant="outline" onClick={() => setEditingItem(null)}>
                      取消
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="font-medium">{item.title}</div>
                  <div className="text-sm text-gray-600">
                    {item.ageGroup} · {item.domain}
                  </div>
                  <div className="text-sm text-gray-500">{item.content}</div>
                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => setEditingItem(item)}>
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
