import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: '管理后台',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-lg font-semibold text-gray-900">
              幼儿园教育评价证据库 · 管理后台
            </Link>
            <nav className="flex items-center gap-2 text-sm text-gray-600">
              <Link href="/admin/knowledge-bases" className="hover:text-gray-900">
                知识库
              </Link>
              <span className="text-gray-300">/</span>
              <Link href="/admin/knowledge-items" className="hover:text-gray-900">
                知识条目
              </Link>
              <span className="text-gray-300">/</span>
              <Link href="/admin/cases" className="hover:text-gray-900">
                案例
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/">返回前台</Link>
            </Button>
          </div>
        </div>
      </div>
      <main className="container mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
