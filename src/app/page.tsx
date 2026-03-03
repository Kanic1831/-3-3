import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { GraduationCap, Search, Brain, BookOpen } from 'lucide-react';

export const metadata = {
  title: '幼儿园教育评价证据库',
  description: '面向幼儿园教师的教育评价辅助工具',
};

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="container mx-auto px-4 py-12 md:py-20">
        {/* 页面标题 */}
        <div className="mb-16 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-blue-100 p-3 dark:bg-blue-900/30">
            <GraduationCap className="h-10 w-10 text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-gray-900 dark:text-white md:text-5xl">
            幼儿园教育评价证据库
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-gray-600 dark:text-gray-400">
            结构化知识库查询 · AI行为分析 · 案例参考
          </p>
        </div>

        {/* 功能模块入口 */}
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-3">
          {/* 模块1：幼儿发展步阶查询 */}
          <Link href="/step-query">
            <div className="group flex h-full flex-col items-center space-y-4 rounded-2xl border-2 border-transparent bg-white p-8 shadow-lg transition-all hover:border-blue-500 hover:shadow-xl dark:bg-gray-800">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600 transition-colors group-hover:bg-blue-500 group-hover:text-white dark:bg-blue-900/30 dark:text-blue-400">
                <Search className="h-8 w-8" />
              </div>
              <div className="text-center">
                <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                  幼儿发展步阶查询
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  查询科学依据，精准识别幼儿发展状态
                </p>
              </div>
              <Button variant="ghost" className="w-full group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20">
                进入查询
              </Button>
            </div>
          </Link>

          {/* 模块2：幼儿行为循证分析 */}
          <Link href="/behavior-analysis">
            <div className="group flex h-full flex-col items-center space-y-4 rounded-2xl border-2 border-transparent bg-white p-8 shadow-lg transition-all hover:border-purple-500 hover:shadow-xl dark:bg-gray-800">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 text-purple-600 transition-colors group-hover:bg-purple-500 group-hover:text-white dark:bg-purple-900/30 dark:text-purple-400">
                <Brain className="h-8 w-8" />
              </div>
              <div className="text-center">
                <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                  幼儿行为循证分析
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  AI分析观察记录，提供专业解读与策略
                </p>
              </div>
              <Button variant="ghost" className="w-full group-hover:bg-purple-50 dark:group-hover:bg-purple-900/20">
                开始分析
              </Button>
            </div>
          </Link>

          {/* 模块3：观察与评价案例查询 */}
          <Link href="/case-query">
            <div className="group flex h-full flex-col items-center space-y-4 rounded-2xl border-2 border-transparent bg-white p-8 shadow-lg transition-all hover:border-green-500 hover:shadow-xl dark:bg-gray-800">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 transition-colors group-hover:bg-green-500 group-hover:text-white dark:bg-green-900/30 dark:text-green-400">
                <BookOpen className="h-8 w-8" />
              </div>
              <div className="text-center">
                <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                  观察与评价案例查询
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  优秀案例参考，助力教学实践
                </p>
              </div>
              <Button variant="ghost" className="w-full group-hover:bg-green-50 dark:group-hover:bg-green-900/20">
                查看案例
              </Button>
            </div>
          </Link>
        </div>

        {/* 底部信息 */}
        <div className="mt-20 text-center text-sm text-gray-500 dark:text-gray-500">
          <p>© 2024 幼儿园教育评价证据库 | 仅供教育研究使用</p>
        </div>
      </div>
    </div>
  );
}
