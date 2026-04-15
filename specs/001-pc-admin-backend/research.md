# Research: PC 后台技术选型（Phase 0）

**Feature**: 001-pc-admin-backend  
**Purpose**: 确定路由、UI 组件库、请求层与状态策略，在满足规格前提下减少开发量。

---

## 1. 路由

- **Decision**: 使用 **react-router-dom**（v6）。
- **Rationale**: SPA 需侧边栏与内容区对应不同 URL，便于直接打开某模块或详情；React 生态标准方案，与 Vite 无冲突。
- **Alternatives considered**: 无路由、仅 useState 切换 — 无法支持深链接与浏览器后退，不采纳。

---

## 2. UI 组件库（表格、布局、分页、表单控件）

- **Decision**: 使用 **Ant Design (antd)**。
- **Rationale**: 后台多列表与详情页，Table、DatePicker、Pagination、Layout、Message/Alert 等开箱即用，中文友好，可显著减少自写组件与样式工作量。
- **Alternatives considered**: Arco Design — 同样适合中后台，可选；纯手写 + headless — 开发量大，本期不采纳；MUI — 风格偏 Material，与常见国内后台习惯略不同，不优先。

---

## 3. HTTP 请求与错误处理

- **Decision**: 使用 **原生 fetch** + 项目内**薄封装**（base URL、Content-Type、body 序列化、响应解析及 errCode/errMsg 统一转为前端错误态）。
- **Rationale**: 所有接口均为 POST + JSON，无文件上传等特殊需求；薄封装即可满足，不引入 axios，依赖更少；错误统一在封装层处理，便于满足 FR-004。
- **Alternatives considered**: Axios — 功能充足但非必需；SWR/React Query 仅负责状态与缓存，不替代请求封装。

---

## 4. 服务端状态（列表/详情加载、缓存、错误态）

- **Decision**: 使用 **TanStack Query (React Query)**。
- **Rationale**: 10 个模块的列表与详情均依赖后端，需要 loading/error 态、可选缓存与 refetch；React Query 统一处理这些逻辑，减少重复的 useState/useEffect 与错误边界代码，便于满足 SC-002/SC-003。
- **Alternatives considered**: 仅 useState + useEffect — 可行但每个列表/详情都需手写加载与错误处理，重复多；SWR — 与 React Query 类似，选型其一即可，React Query 文档与生态略占优。

---

## 5. 环境与配置

- **Decision**: Base URL 通过 **环境变量**（如 `VITE_ADMIN_API_BASE`）配置，默认值为文档中的 Base URL；开发与生产可覆盖。
- **Rationale**: 避免硬编码，便于切换环境；Vite 约定 `VITE_` 前缀暴露给前端。
- **Alternatives considered**: 写死在代码中 — 不利于多环境，不采纳。

---

## 总结

| 领域       | 选型               | 说明                         |
|------------|--------------------|------------------------------|
| 路由       | react-router-dom v6| 侧栏 + 内容区 + 深链接        |
| UI         | Ant Design (antd)  | 表格、分页、布局、日期、提示  |
| HTTP       | fetch + 薄封装     | POST JSON、统一错误处理       |
| 服务端状态 | TanStack Query     | 列表/详情 loading/error/缓存  |
| 配置       | VITE_ADMIN_API_BASE| 后端 Base URL 可配置          |

以上选型均无需进一步 NEEDS CLARIFICATION，可直接进入 Phase 1 设计与实现。
