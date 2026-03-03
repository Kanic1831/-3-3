# 快速开始指南

## 🚀 5分钟快速部署

### 前置要求
- Node.js 24+
- pnpm
- PostgreSQL 数据库

---

## 步骤1：解压和安装

```bash
# 解压
tar -xzf kindergarten-evidence-code.tar.gz
cd projects

# 安装依赖
pnpm install
```

---

## 步骤2：配置数据库

```bash
# 编辑 .env，设置数据库连接
# DATABASE_URL=postgresql://用户名:密码@主机:端口/数据库名?sslmode=require
```

---

## 步骤3：初始化数据库

```bash
# 一键初始化
npx tsx scripts/init-database.ts
```

---

## 步骤4：启动服务

```bash
pnpm dev
```

访问：http://localhost:5000

---

## ✅ 测试查询

1. 进入"步阶查询"
2. 选择年龄段：3-4岁
3. 选择领域：健康
4. 点击"查询"

---

## 🆘 常见问题

**问题：pnpm install 失败**
解决：确保使用 pnpm

**问题：数据库连接失败**
解决：检查 DATABASE_URL 是否正确

---

完整文档：查看 README.md
