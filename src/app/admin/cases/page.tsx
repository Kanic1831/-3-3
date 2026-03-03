'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface CaseItem {
  id: number;
  title: string;
  domain: string;
  ageGroup: string;
  background: string;
  keyEvidence: string;
  evidenceAnalysis: string;
  supportStrategy: string;
}

const AGE_GROUPS = ['3-4岁', '4-5岁', '5-6岁'];
const DOMAINS = ['健康', '社会', '语言', '科学', '艺术'];

export default function CasesAdminPage() {
  const [items, setItems] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filterDomain, setFilterDomain] = useState('');
  const [filterAgeGroup, setFilterAgeGroup] = useState('');

  const [formTitle, setFormTitle] = useState('');
  const [formDomain, setFormDomain] = useState('');
  const [formAgeGroup, setFormAgeGroup] = useState('');
  const [formBackground, setFormBackground] = useState('');
  const [formKeyEvidence, setFormKeyEvidence] = useState('');
  const [formEvidenceAnalysis, setFormEvidenceAnalysis] = useState('');
  const [formSupportStrategy, setFormSupportStrategy] = useState('');

  const [editingItem, setEditingItem] = useState<CaseItem | null>(null);
  const [jsonInput, setJsonInput] = useState('');

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterDomain) params.set('domain', filterDomain);
      if (filterAgeGroup) params.set('ageGroup', filterAgeGroup);
      const response = await fetch(`/api/admin/cases?${params.toString()}`);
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
    if (!formTitle || !formDomain || !formAgeGroup) {
      setError('请填写标题、领域、年龄段');
      return;
    }
    const response = await fetch('/api/admin/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: formTitle,
        domain: formDomain,
        ageGroup: formAgeGroup,
        background: formBackground,
        keyEvidence: formKeyEvidence,
        evidenceAnalysis: formEvidenceAnalysis,
        supportStrategy: formSupportStrategy,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || '创建失败');
      return;
    }
    setFormTitle('');
    setFormBackground('');
    setFormKeyEvidence('');
    setFormEvidenceAnalysis('');
    setFormSupportStrategy('');
    fetchItems();
  };

  const handleUpdate = async () => {
    if (!editingItem) return;
    const response = await fetch(`/api/admin/cases/${editingItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingItem),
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
    if (!confirm('确认删除该案例？')) return;
    const response = await fetch(`/api/admin/cases/${id}`, { method: 'DELETE' });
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
      const response = await fetch('/api/admin/cases/import', {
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
        <h1 className="text-2xl font-bold text-gray-900">案例管理</h1>
        <p className="text-sm text-gray-600">维护观察与评价典型案例。</p>
        {error && <div className="mt-2 text-sm text-red-600">{error}</div>}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>筛选查询</CardTitle>
          <CardDescription>按领域与年龄段筛选</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label>领域</Label>
            <Select value={filterDomain} onValueChange={setFilterDomain}>
              <SelectTrigger>
                <SelectValue placeholder="请选择" />
              </SelectTrigger>
              <SelectContent>
                {DOMAINS.map((domain) => (
                  <SelectItem key={domain} value={domain}>
                    {domain}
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
          <div className="flex items-end">
            <Button onClick={fetchItems}>查询</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>新增案例</CardTitle>
          <CardDescription>创建单条案例</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>标题</Label>
              <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>领域</Label>
              <Select value={formDomain} onValueChange={setFormDomain}>
                <SelectTrigger>
                  <SelectValue placeholder="请选择" />
                </SelectTrigger>
                <SelectContent>
                  {DOMAINS.map((domain) => (
                    <SelectItem key={domain} value={domain}>
                      {domain}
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
          </div>
          <div className="space-y-2">
            <Label>案例背景</Label>
            <Textarea value={formBackground} onChange={(e) => setFormBackground(e.target.value)} rows={3} />
          </div>
          <div className="space-y-2">
            <Label>关键证据</Label>
            <Textarea value={formKeyEvidence} onChange={(e) => setFormKeyEvidence(e.target.value)} rows={3} />
          </div>
          <div className="space-y-2">
            <Label>证据分析</Label>
            <Textarea value={formEvidenceAnalysis} onChange={(e) => setFormEvidenceAnalysis(e.target.value)} rows={3} />
          </div>
          <div className="space-y-2">
            <Label>支持策略</Label>
            <Textarea value={formSupportStrategy} onChange={(e) => setFormSupportStrategy(e.target.value)} rows={3} />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <Button onClick={handleCreate}>新增案例</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>批量导入</CardTitle>
          <CardDescription>粘贴 JSON 数组并导入</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder='[{"title":"...","domain":"健康","ageGroup":"3-4岁","background":"...","keyEvidence":"...","evidenceAnalysis":"...","supportStrategy":"..."}]'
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
          <CardTitle>案例列表</CardTitle>
          <CardDescription>当前筛选结果</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && <div className="text-sm text-gray-600">加载中...</div>}
          {!loading && items.length === 0 && <div className="text-sm text-gray-600">暂无案例</div>}
          {items.map((item) => (
            <div key={item.id} className="rounded-lg border p-4">
              {editingItem && editingItem.id === item.id ? (
                <div className="space-y-3">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label>标题</Label>
                      <Input
                        value={editingItem.title}
                        onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                      />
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
                          {DOMAINS.map((domain) => (
                            <SelectItem key={domain} value={domain}>
                              {domain}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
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
                  </div>
                  <div className="space-y-2">
                    <Label>案例背景</Label>
                    <Textarea
                      value={editingItem.background}
                      onChange={(e) => setEditingItem({ ...editingItem, background: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>关键证据</Label>
                    <Textarea
                      value={editingItem.keyEvidence}
                      onChange={(e) => setEditingItem({ ...editingItem, keyEvidence: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>证据分析</Label>
                    <Textarea
                      value={editingItem.evidenceAnalysis}
                      onChange={(e) => setEditingItem({ ...editingItem, evidenceAnalysis: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>支持策略</Label>
                    <Textarea
                      value={editingItem.supportStrategy}
                      onChange={(e) => setEditingItem({ ...editingItem, supportStrategy: e.target.value })}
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
