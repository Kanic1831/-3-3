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
# 复制配置文件
cp .env .env.local

# 编辑 .env，设置数据库连接
# DATABASE_URL=postgresql://用户名:密码@主机:端口/数据库名?sslmode=require
```

---

## 步骤3：初始化数据库

```bash
# 一键初始化（自动创建知识库并导入905条数据）
npx tsx scripts/init-database.ts
```

**预期输出：**
```
==========================================
幼儿园教育评价证据库 - 数据库初始化脚本
==========================================

📋 第1步：创建知识库...
    成功

📋 第2步：导入知识库数据...
   找到 113 条记录
   导入: 113 条
   跳过: 0 条

📋 第3步：生成embedding向量...
   更新: 113 条

📋 第4步：验证数据...
   ✅ 验证成功！找到 X 条相关记录

✅ 初始化完成！
```

---

## 步骤4：启动服务

```bash
# 开发模式
pnpm dev

# 或生产模式
pnpm run build
pnpm start
```

---

## 步骤5：访问应用

打开浏览器：http://localhost:5000

---

## ✅ 测试查询

1. 进入"步阶查询"
2. 选择年龄段：3-4岁
3. 选择领域：健康
4. 点击"查询"

应该能看到相关的知识库内容。

---

## 🆘 常见问题

### 问题：pnpm install 失败
**解决：** 确保使用的是 pnpm，不是 npm 或 yarn

### 问题：数据库连接失败
**解决：** 检查 .env 中的 DATABASE_URL 是否正确

### 问题：初始化脚本失败
**解决：** 确保数据库已创建，且 .env 配置正确

---

## 📚 更多信息

查看完整部署文档：`DEPLOYMENT_GUIDE.md`

查看项目说明：`README.md`
