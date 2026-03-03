'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, BookOpen, Search } from 'lucide-react';
import { apiPost } from '@/lib/api-client';
import type { CaseItem, CaseQueryResponse } from '@/types/case';

export default function CaseQueryPage() {
  const [selectedDomain, setSelectedDomain] = useState<string>('');
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>('');
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [selectedCase, setSelectedCase] = useState<CaseItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // 发展领域
  const domains = ['健康', '社会', '语言', '科学', '艺术'];

  // 年龄段
  const ageGroups = ['3-4岁', '4-5岁', '5-6岁'];

  // 查询案例
  useEffect(() => {
    if (selectedDomain && selectedAgeGroup) {
      fetchCases();
    }
  }, [selectedDomain, selectedAgeGroup]);

  const fetchCases = async () => {
    setIsLoading(true);
    try {
      const data = await apiPost<CaseQueryResponse>('/api/cases/query', {
        domain: selectedDomain,
        ageGroup: selectedAgeGroup,
      });
      setCases(data.cases || []);
      setSelectedCase(null);
    } catch (error) {
      console.error('查询失败:', error);
      alert('查询失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setSelectedDomain('');
    setSelectedAgeGroup('');
    setCases([]);
    setSelectedCase(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-teal-50 to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* 导航栏 */}
        <div className="mb-8">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              返回首页
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-green-600 dark:text-green-400" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                观察与评价案例查询
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                优秀案例参考，助力教学实践
              </p>
            </div>
          </div>
        </div>

        {/* 筛选区域 */}
        <Card className="mb-8 dark:bg-gray-800">
          <CardHeader>
            <CardTitle>筛选条件</CardTitle>
            <CardDescription>选择领域和年龄段查询案例</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* 领域选择 */}
              <div>
                <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">发展领域</h3>
                <div className="flex flex-wrap gap-2">
                  {domains.map((domain) => (
                    <Button
                      key={domain}
                      variant={selectedDomain === domain ? 'default' : 'outline'}
                      onClick={() => {
                        setSelectedDomain(domain);
                        setSelectedCase(null);
                      }}
                    >
                      {domain}
                    </Button>
                  ))}
                </div>
              </div>

              {/* 年龄段选择 */}
              {selectedDomain && (
                <div>
                  <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">年龄段</h3>
                  <div className="flex flex-wrap gap-2">
                    {ageGroups.map((age) => (
                      <Button
                        key={age}
                        variant={selectedAgeGroup === age ? 'default' : 'outline'}
                        onClick={() => setSelectedAgeGroup(age)}
                      >
                        {age}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* 重置按钮 */}
              {selectedDomain && selectedAgeGroup && (
                <div>
                  <Button variant="ghost" onClick={handleReset}>
                    重置筛选条件
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 案例列表 */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center text-gray-600 dark:text-gray-400">加载中...</div>
          </div>
        )}

        {!isLoading && cases.length > 0 && !selectedCase && (
          <div className="space-y-4">
            <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              找到 {cases.length} 个案例
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {cases.map((case_) => (
                <Card
                  key={case_.id}
                  className="cursor-pointer transition-all hover:shadow-lg dark:bg-gray-800"
                  onClick={() => setSelectedCase(case_)}
                >
                  <CardHeader>
                    <div className="mb-2 flex gap-2">
                      <Badge variant="secondary">{case_.domain}</Badge>
                      <Badge variant="outline">{case_.ageGroup}</Badge>
                    </div>
                    <CardTitle className="line-clamp-2">{case_.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="line-clamp-3 text-sm text-gray-600 dark:text-gray-400">
                      {case_.background}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {!isLoading && cases.length === 0 && selectedDomain && selectedAgeGroup && (
          <Card className="dark:bg-gray-800">
            <CardContent className="py-12 text-center">
              <Search className="mx-auto mb-4 h-12 w-12 text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400">暂无相关案例</p>
            </CardContent>
          </Card>
        )}

        {/* 案例详情 */}
        {selectedCase && (
          <div className="space-y-6">
            <Button variant="outline" onClick={() => setSelectedCase(null)}>
              返回案例列表
            </Button>

            {/* 案例标题 */}
            <Card className="dark:bg-gray-800">
              <CardHeader>
                <div className="mb-2 flex gap-2">
                  <Badge variant="secondary">{selectedCase.domain}</Badge>
                  <Badge variant="outline">{selectedCase.ageGroup}</Badge>
                </div>
                <CardTitle className="text-2xl">{selectedCase.title}</CardTitle>
              </CardHeader>
            </Card>

            {/* 案例背景 */}
            <Card className="dark:bg-gray-800">
              <CardHeader>
                <CardTitle>案例背景</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                  {selectedCase.background}
                </div>
              </CardContent>
            </Card>

            {/* 关键证据 */}
            <Card className="dark:bg-gray-800">
              <CardHeader>
                <CardTitle>关键证据</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                  {selectedCase.keyEvidence}
                </div>
              </CardContent>
            </Card>

            {/* 证据分析 */}
            <Card className="dark:bg-gray-800">
              <CardHeader>
                <CardTitle>证据分析</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                  {selectedCase.evidenceAnalysis}
                </div>
              </CardContent>
            </Card>

            {/* 支持策略 */}
            <Card className="dark:bg-gray-800">
              <CardHeader>
                <CardTitle>支持策略</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                  {selectedCase.supportStrategy}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
