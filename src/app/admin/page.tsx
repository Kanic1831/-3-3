import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminHomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">管理后台</h1>
        <p className="text-sm text-gray-600">维护知识库与案例内容，保障教师端查询结果准确。</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/admin/knowledge-bases">
          <Card className="cursor-pointer transition-all hover:shadow-md">
            <CardHeader>
              <CardTitle>知识库管理</CardTitle>
              <CardDescription>维护三套知识库基础信息</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-gray-600">
              新增、编辑、删除知识库
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/knowledge-items">
          <Card className="cursor-pointer transition-all hover:shadow-md">
            <CardHeader>
              <CardTitle>知识条目管理</CardTitle>
              <CardDescription>维护各年龄段与领域条目</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-gray-600">
              批量导入与查询维护
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/cases">
          <Card className="cursor-pointer transition-all hover:shadow-md">
            <CardHeader>
              <CardTitle>案例管理</CardTitle>
              <CardDescription>维护观察与评价典型案例</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-gray-600">
              新增、编辑、删除案例
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
