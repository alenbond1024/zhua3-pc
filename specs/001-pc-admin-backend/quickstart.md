# Quickstart: PC 后台本地运行

**Feature**: 001-pc-admin-backend  
**仓库**: 单前端仓库，无后端服务需启动。

---

## 环境要求

- Node.js 18+
- pnpm（推荐）或 npm / yarn

---

## 安装依赖

```bash
pnpm install
```

若引入 Ant Design、React Router、TanStack Query，需在实现阶段一并安装，例如：

```bash
pnpm add react-router-dom antd @tanstack/react-query
```

---

## 环境变量（可选）

| 变量名                 | 说明           | 默认值 |
|------------------------|----------------|--------|
| `VITE_ADMIN_API_BASE`  | Admin API 根地址 | 文档中的 Base URL |

不设置则使用默认 Base URL；本地需替换时可在项目根目录创建 `.env.development`：

```bash
VITE_ADMIN_API_BASE=https://your-api-host.com
```

---

## 启动开发服务器

```bash
pnpm dev
```

浏览器访问终端提示的地址（通常 `http://localhost:5173`）。若已实现路由，可通过侧边栏或直接输入路径访问各模块。

---

## 构建与预览

```bash
pnpm build
pnpm preview
```

构建产物在 `dist/`，预览会使用与开发相同的环境变量逻辑（若在 build 时注入）。

---

## 注意事项

- 调用 Admin API 时需确保目标环境允许当前域名 CORS；若接口需登录，前端需在请求中携带认证信息（实现时按项目约定处理）。
- 首次运行若未实现登录，可能仅能访问静态布局；完成接口封装与路由后即可访问各模块列表与详情。
