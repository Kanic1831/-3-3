# 幼儿园教育评价证据库 - 部署指南

## 📦 项目概述

**项目名称：** 幼儿园教育评价证据库 WEB应用
**技术栈：** Next.js 16 + TypeScript + PostgreSQL + shadcn/ui
**功能：** 幼儿发展步阶查询、行为循证分析、观察与评价案例查询

---

## 🚀 快速开始

### 1. 解压代码包

```bash
tar -xzf kindergarten-evidence-code.tar.gz
cd projects
```

### 2. 安装依赖

```bash
pnpm install
```

**注意：必须使用 pnpm，不要用 npm 或 yarn。**

### 3. 配置环境变量

#### 复制环境变量模板

```bash
cp .env.example .env
```

#### 编辑 .env 文件，配置以下变量：

```bash
# 数据库配置（必填）
DATABASE_URL=postgresql://用户名:密码@主机:端口/数据库名?sslmode=require

# 对象存储配置（如果需要使用）
COZE_BUCKET_ENDPOINT_URL=
COZE_BUCKET_NAME=

# API配置（可选）
NEXT_PUBLIC_API_URL=
```

**数据库配置示例：**
```bash
DATABASE_URL=postgresql://postgres:password@localhost:5432/kindergarten_db?sslmode=prefer
```

### 4. 初始化数据库

#### 方法1：自动初始化（推荐）

首次启动服务时会自动检测并初始化数据库。

#### 方法2：手动初始化

```bash
# 初始化知识库和导入数据
npx tsx scripts/init-database.ts

# 或者使用 Bash 脚本
bash scripts/init-database.sh
```

### 5. 启动服务

#### 开发模式

```bash
pnpm dev
```

访问：http://localhost:5000

#### 生产模式

```bash
# 构建
pnpm run build

# 启动
pnpm start
```

---

## 🗄️ 数据库配置

### 支持的数据库

- PostgreSQL 12+
- 需要支持 ILIKE（不区分大小写匹配）

### 创建数据库

```sql
CREATE DATABASE kindergarten_db;
```

### 运行数据库迁移

```bash
npx drizzle-kit push
```

---

## 🌐 部署到平台

### 1. Vercel 部署

#### 步骤：

1. **连接 GitHub 仓库**
   - 将代码推送到 GitHub
   - 在 Vercel 中导入项目

2. **配置环境变量**
   ```
   DATABASE_URL = 你的PostgreSQL连接字符串
   ```

3. **设置构建命令**
   ```
   Build Command: pnpm run build
   Output Directory: .next
   Install Command: pnpm install
   ```

4. **点击 Deploy**

5. **部署后，访问域名**
   - 首次查询会自动初始化数据库

---

### 2. Railway 部署

#### 步骤：

1. **在 Railway 创建新项目**
   - 选择 "Deploy from GitHub repo"

2. **添加 PostgreSQL 服务**
   - 在项目设置中添加 PostgreSQL 插件

3. **配置环境变量**
   ```
   DATABASE_URL = {{Postgres.DATABASE_URL}}
   ```

4. **构建并部署**
   - Railway 会自动检测 Next.js 项目并部署

5. **首次访问会自动初始化数据库**

---

### 3. 自建服务器部署

#### 步骤：

1. **安装 Node.js 24+**

2. **上传代码到服务器**

```bash
scp -r projects/ user@your-server:/var/www/
```

3. **在服务器上安装依赖**

```bash
cd /var/www/projects
pnpm install
```

4. **配置 .env 文件**

5. **构建项目**

```bash
pnpm run build
```

6. **使用 PM2 启动服务**

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start npm --name "kindergarten" -- start

# 设置开机自启
pm2 startup
pm2 save
```

7. **配置 Nginx 反向代理**

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

8. **配置 SSL（使用 Let's Encrypt）**

```bash
certbot --nginx -d your-domain.com
```

---

## 📊 数据初始化说明

### 数据文件位置

```
scripts/knowledge-items.json
```

### 包含内容

- 905 条知识库条目
- 涵盖健康、语言、社会、科学、艺术五大领域
- 3-4岁、4-5岁、5-6岁三个年龄段

### 初始化方式

**方式1：自动初始化（推荐）**
- API 接口会在首次查询时自动检测并初始化
- 代码位于 `src/lib/database-init.ts`
- 在 `/api/knowledge-query/free` 和 `/api/knowledge-query/hierarchy` 中自动调用

**方式2：手动初始化**
```bash
npx tsx scripts/init-database.ts
```

**方式3：通过 API 初始化**
```bash
curl -X POST http://localhost:5000/api/knowledge-base/init
curl -X POST http://localhost:5000/api/knowledge-base/import \
  -H "Content-Type: application/json" \
  -d @scripts/knowledge-items.json
```

---

## 🔍 故障排查

### 问题1：查询失败，返回500错误

**可能原因：**
- 数据库未初始化

**解决方法：**
```bash
npx tsx scripts/init-database.ts
```

---

### 问题2：数据库连接失败

**检查清单：**
1. DATABASE_URL 是否正确配置
2. 数据库是否创建
3. 网络是否通畅
4. SSL 配置是否正确

**测试连接：**
```bash
psql $DATABASE_URL
```

---

### 问题3：构建失败

**检查清单：**
1. 是否使用 pnpm 而非 npm/yarn
2. Node.js 版本是否 >= 24
3. 环境变量是否配置

---

### 问题4：端口被占用

**修改端口：**
```bash
# 开发模式
pnpm dev --port 3000

# 生产模式
pnpm start --port 3000
```

---

## 📁 项目结构

```
projects/
├── src/
│   ├── app/                    # Next.js 页面和 API 路由
│   │   ├── api/
│   │   │   ├── auto-init/      # 自动初始化接口
│   │   │   ├── health/         # 健康检查接口
│   │   │   ├── knowledge-base/ # 知识库管理
│   │   │   ├── knowledge-query/ # 知识库查询
│   │   │   ├── behavior-analysis/ # 行为分析
│   │   │   ├── cases/          # 案例查询
│   │   │   └── rag/            # RAG 语义搜索
│   │   ├── behavior-analysis/  # 行为分析页面
│   │   ├── case-query/         # 案例查询页面
│   │   └── step-query/         # 步阶查询页面
│   ├── components/             # React 组件
│   │   └── ui/                 # shadcn/ui 组件
│   ├── lib/                    # 工具函数
│   │   ├── api-client.ts       # API 客户端
│   │   ├── database-init.ts    # 数据库自动初始化
│   │   └── ragService.ts       # RAG 服务
│   └── storage/                # 数据库模型
│       └── database/           # Drizzle ORM 模型
├── scripts/                    # 脚本
│   ├── init-database.ts        # 数据库初始化脚本
│   ├── init-database.sh        # Bash 初始化脚本
│   ├── init-database-direct.ts # 直接数据库操作脚本
│   ├── knowledge-items.json    # 知识库数据
│   ├── build.sh                # 构建脚本
│   ├── start.sh                # 启动脚本
│   └── prepare.sh              # 预处理脚本
├── drizzle/                    # Drizzle 迁移文件
├── assets/                     # 资源文件
├── docs/                       # 文档
├── .env                        # 环境变量（需要手动配置）
├── .env.example                # 环境变量模板
├── .coze                       # Coze 平台配置
├── package.json                # 依赖配置
├── tsconfig.json               # TypeScript 配置
├── next.config.ts              # Next.js 配置
├── drizzle.config.ts           # Drizzle 配置
└── README.md                   # 项目说明
```

---

## 🔑 环境变量详细说明

### 必填变量

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `DATABASE_URL` | PostgreSQL 数据库连接字符串 | `postgresql://user:pass@host:5432/db` |

### 可选变量

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `NEXT_PUBLIC_API_URL` | API 基础地址（用于前后端分离部署） | `http://localhost:5000` |
| `COZE_BUCKET_ENDPOINT_URL` | 对象存储端点 | `https://s3.example.com` |
| `COZE_BUCKET_NAME` | 对象存储桶名 | `my-bucket` |

---

## 📝 开发指南

### 添加新页面

```bash
# 创建新页面
mkdir -p src/app/my-page
touch src/app/my-page/page.tsx
```

### 添加新 API 路由

```bash
# 创建新 API 路由
mkdir -p src/app/api/my-endpoint
touch src/app/api/my-endpoint/route.ts
```

### 数据库迁移

```bash
# 生成迁移文件
npx drizzle-kit generate

# 推送到数据库
npx drizzle-kit push

# 查看数据库状态
npx drizzle-kit studio
```

---

## 🆘 技术支持

### 常见问题

**Q: 必须使用 pnpm 吗？**
A: 是的，项目配置了 pnpm 严格模式。

**Q: 数据库初始化很慢怎么办？**
A: 首次初始化需要导入 905 条数据并生成 embedding，大约需要 2-3 分钟。

**Q: 可以使用其他数据库吗？**
A: 目前只支持 PostgreSQL，因为使用了 ILIKE 等特性。

**Q: 如何备份数据？**
A: 使用 pg_dump 备份 PostgreSQL 数据库。

---

## 📞 联系方式

如果遇到部署问题，请提供：
1. 错误信息（完整的错误堆栈）
2. 环境配置（隐藏敏感信息）
3. 部署平台（Vercel/Railway/自建等）

---

## 📜 更新日志

### v1.0.0 (2026-01-26)

- ✅ 完整的知识库查询功能
- ✅ 幼儿发展步阶查询
- ✅ 行为循证分析（集成 AI）
- ✅ 观察与评价案例查询
- ✅ RAG 语义搜索
- ✅ 数据库自动初始化
- ✅ 健康检查接口
- ✅ 详细的错误日志

---

## 🎯 下一步

1. **解压代码包**
2. **配置数据库**
3. **运行初始化脚本**
4. **启动服务**
5. **测试查询功能**

祝部署顺利！🚀
