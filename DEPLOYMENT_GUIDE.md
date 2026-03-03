# 幼儿园教育评价证据库 - 部署指南

## 📦 项目信息

**项目名称：** 幼儿园教育评价证据库
**技术栈：** Next.js 16 + TypeScript + PostgreSQL + shadcn/ui

---

## 🚀 部署步骤

### 1. 解压代码

```bash
tar -xzf kindergarten-evidence-code.tar.gz
cd projects
```

### 2. 安装依赖

```bash
pnpm install
```

### 3. 配置环境变量

编辑 `.env` 文件：

```bash
DATABASE_URL=postgresql://用户名:密码@主机:端口/数据库名?sslmode=require
```

### 4. 初始化数据库

```bash
npx tsx scripts/init-database.ts
```

### 5. 启动服务

```bash
pnpm dev
```

访问：http://localhost:5000

---

## 🌐 平台部署

### Vercel 部署

1. 推送到 GitHub
2. 在 Vercel 导入项目
3. 配置环境变量：`DATABASE_URL`
4. 部署

### Railway 部署

1. 创建新项目
2. 添加 PostgreSQL
3. 配置环境变量
4. 部署

---

## 📁 项目结构

```
projects/
├── src/app/          # 页面和 API
├── scripts/          # 初始化脚本
├── package.json      # 依赖
└── README.md         # 详细说明
```

---

## 🔍 故障排查

**查询失败：** 运行初始化脚本
**连接失败：** 检查 DATABASE_URL

---

## 📞 技术支持

提供错误信息和环境配置。
