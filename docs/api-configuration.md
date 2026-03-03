# API 配置说明

## 本地开发环境

在本地开发时，无需任何配置。前端会自动使用相对路径（如 `/api/xxx`）发送请求，这些请求会自动发送到 `localhost:5000`。

### 默认配置
```bash
# .env.local (默认配置)
NEXT_PUBLIC_API_URL=
```

## 预览/生产环境

如果需要在预览或生产环境中访问应用，可以通过配置 `NEXT_PUBLIC_API_URL` 来指定 API 服务器地址。

### 配置步骤

1. **编辑 `.env.local` 文件**：
   ```bash
   NEXT_PUBLIC_API_URL=http://localhost:5000
   ```

2. **重启开发服务器**：
   ```bash
   # 停止当前服务
   # 然后重新启动
   coze dev
   ```

3. **验证配置**：
   - 访问你的预览 URL（如 `https://r8r95rh3v2.coze.site`）
   - 尝试使用查询功能
   - 所有 API 请求会发送到 `http://localhost:5000`

## 工作原理

API 客户端工具（`src/lib/api-client.ts`）会自动检测环境变量：

- **如果设置了 `NEXT_PUBLIC_API_URL`**：所有请求会发送到指定的完整 URL
- **如果未设置**：使用相对路径（默认行为）

## 使用示例

### 场景 1：本地开发（默认）
```bash
# .env.local
NEXT_PUBLIC_API_URL=

# 实际请求
/api/knowledge-query/hierarchy → http://localhost:5000/api/knowledge-query/hierarchy
```

### 场景 2：预览环境访问
```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:5000

# 从 https://r8r95rh3v2.coze.site 访问时
/api/knowledge-query/hierarchy → http://localhost:5000/api/knowledge-query/hierarchy
```

### 场景 3：生产环境部署
```bash
# .env.local
NEXT_PUBLIC_API_URL=https://api.example.com

# 实际请求
/api/knowledge-query/hierarchy → https://api.example.com/api/knowledge-query/hierarchy
```

## 常见问题

### Q: 为什么预览环境下点击查询没有反应？
A: 请检查是否配置了 `NEXT_PUBLIC_API_URL`，并确保 API 服务器可访问。

### Q: 如何查看当前的 API URL 配置？
A: 在浏览器控制台运行：
```javascript
console.log(process.env.NEXT_PUBLIC_API_URL)
```

### Q: 修改配置后需要重启服务吗？
A: 是的，修改环境变量后需要重启开发服务器才能生效。

## 注意事项

1. **环境变量名前缀**：必须使用 `NEXT_PUBLIC_` 前缀，否则变量不会暴露给客户端
2. **安全性**：不要在环境变量中存储敏感信息
3. **CORS 配置**：如果 API 服务器和前端不在同一域名，需要配置 CORS
