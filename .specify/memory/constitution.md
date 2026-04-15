<!--
Sync Impact Report (2026-03-26)
================================
Version Change: 1.1.0 → 1.1.1
- Type: PATCH（治理措辞澄清与合规检查强化，无新增或移除核心原则）

Modified Principles:
- I. 组件化优先（Component-First）→ I. 组件化优先（Component-First）(unchanged)
- II. 桌面端与移动端双端范式（Responsive Paradigm）→ II. 桌面端与移动端双端范式（Responsive Paradigm）(unchanged)
- III. 数据流单向（Remote-Only, No Local Persistence Except Session）→ III. 数据流单向（Remote-Only, No Local Persistence Except Session）(unchanged)
- IV. 权限驱动路由（RBAC Route Guard）→ IV. 权限驱动路由（RBAC Route Guard）(unchanged)
- V. 只读优先，写操作独立迭代（Read-First）→ V. 只读优先，写操作独立迭代（Read-First）(unchanged)

Added Sections:
- 无

Removed Sections:
- 无

Templates Requiring Updates:
- ✅ .specify/templates/plan-template.md（已核对，Constitution Check 占位与当前治理流程一致）
- ✅ .specify/templates/spec-template.md（已核对，必填场景/需求/成功标准与当前原则一致）
- ✅ .specify/templates/tasks-template.md（已核对，任务组织可覆盖类型检查与移动端验收任务）
- ✅ .specify/templates/checklist-template.md（已核对，无过时特定代理引用）
- ✅ .specify/templates/agent-file-template.md（已核对，无过时特定代理引用）
- ✅ .specify/memory/constitution.md（本次已更新）

Follow-up TODOs:
- 无
-->

# zhua3-pc Constitution

## Core Principles

### I. 组件化优先（Component-First）

新功能必须评估是否可抽为通用组件再落地到具体页面。一次性的页面逻辑写在页面内，跨两个及以上页面复用的交互模式必须封装成独立组件并放入 `src/components/`。组件接口（props）设计需泛型化，避免硬编码业务字段。

**适用范围**：筛选区、列表、详情展示块、移动端布局、弹窗/抽屉等。

### II. 桌面端与移动端双端范式（Responsive Paradigm）

系统同时服务 PC 浏览器和移动端浏览器。断点统一定义为 **768px**（由 `useIsMobile` hook 管理）：

- **桌面端（≥ 768px）**：固定左侧 220px Sider 导航 + 顶栏 + 24px padding Content。
- **移动端（< 768px）**：顶部 56px 导航栏（汉堡图标 + 标题 + 退出）+ 左侧 Drawer 导航 + 12px padding Content。

**移动端适配范式（所有新页面必须遵守）**：

| 交互类型 | 桌面端 | 移动端 |
|----------|--------|--------|
| 全局导航 | 固定左侧 Sider + Menu | 顶栏汉堡 + 左侧 Drawer |
| 筛选区 | `FilterBar`（内联 Card 表单） | `FilterBar` 自动切换为底部 Drawer（`placement="bottom"`） |
| 日期范围选择 | `DatePicker.RangePicker` | `ResponsiveDateRangePicker` → 两个独立 `DatePicker` 上下排列（单月面板，不溢出） |
| 列表 | `ListPageShell`（Table + 分页） | `ListPageShell` + `renderMobileCard` prop → `MobileCardList`（卡片 + simple 分页） |
| 详情展示 | `DescriptionBlock`（column=2） | `DescriptionBlock` 自动响应式 `{ xs: 1, sm: 1, md: 2 }` |
| 编辑抽屉 | `Drawer width={480}` | `Drawer width="100%"` |
| 弹窗 | `Modal`（默认宽度） | `Modal width="90%"` |

**新页面实现移动端的最小步骤**：
1. 在 `ListPageShell` 调用处添加 `renderMobileCard` prop（定义卡片内容 + 操作按钮）。
2. `FilterBar`、`Layout`、`DescriptionBlock` 无需额外操作，开箱即用。
3. 若有 Drawer/Modal，引入 `useIsMobile` 调整宽度。

### III. 数据流单向（Remote-Only, No Local Persistence Except Session）

所有数据来源于远端 Admin API（`src/services/adminApi.ts`），禁止本地数据库或 localStorage 持久化业务数据。列表筛选状态和分页状态可写入 `sessionStorage`（key 格式：`{module}-list-state`），页面刷新后可恢复，但跨 tab 不同步。

### IV. 权限驱动路由（RBAC Route Guard）

侧边栏菜单严格来自登录接口下发的 `routes` 字段，前端不维护全量菜单，`RouteAccessGuard` 拦截无权限路由。新增模块需在 `src/config/adminMenuRegistry.ts` 注册，但实际展示由后端 RBAC 控制。

### V. 只读优先，写操作独立迭代（Read-First）

列表 + 详情为基础能力（P1），写操作（新增/编辑/删除/改价）为后续迭代（P2+）。每个写操作封装为独立组件（Drawer 或 Modal），不内嵌在列表页主渲染树中，通过状态变量（如 `editOrderId`）控制开关。

## 技术栈与目录约定

**技术栈（锁定版本族）**：TypeScript 5.x · React 18 · Vite 5 · Ant Design (antd) · TanStack Query · react-router-dom (Hash Router) · dayjs

**目录约定**：

```text
src/
  hooks/          — 通用 hooks（如 useIsMobile）
  components/     — 通用组件（跨页面复用）
  pages/          — 业务页面，按模块分目录
  services/       — API 调用封装
  config/         — 静态配置（如菜单注册表）
  stores/         — 全局状态（adminAuth）
  types/          — TypeScript 类型定义
specs/            — 功能规格文档（按 NNN-feature-name 命名）
.specify/memory/  — 项目记忆（本 constitution 等）
```

**命名规范**：
- 页面组件：`PascalCase`，文件名与组件名一致（如 `List.tsx`, `Detail.tsx`）。
- 通用组件：`PascalCase`，语义化命名（如 `MobileCardList`, `FilterBar`）。
- Hooks：`camelCase`，以 `use` 开头（如 `useIsMobile`）。
- sessionStorage key：`{module-path}-list-state`（如 `daycare-order-list-state`）。

## 开发工作流

**新增模块标准流程**：
1. 在 `specs/NNN-feature-name/spec.md` 写功能规格。
2. 在 `adminMenuRegistry.ts` 注册菜单项。
3. 在 `router/index.tsx` 添加路由（lazy 加载）。
4. 实现 `List.tsx`（含 `renderMobileCard`）和 `Detail.tsx`（含响应式 `DescriptionBlock`）。
5. 写操作（编辑/改价等）封装为独立 Drawer/Modal 组件，通过状态变量控制。
6. 运行 `npx tsc --noEmit` 确保零类型错误。

**质量门禁**：
- TypeScript 编译必须零报错（`npx tsc --noEmit`）。
- 移动端（375px 宽度）无横向溢出，列表/详情可正常使用。
- 桌面端（≥ 768px）行为与改动前一致（无回归）。

## Governance

本 constitution 是项目开发规范的单一真相来源（Single Source of Truth）。所有新功能开发、组件设计、移动端适配均须遵守上述原则。

**修订规则**：
- PATCH：澄清、措辞修正、新增模块注册记录。
- MINOR：新增原则或对现有原则做实质性扩展。
- MAJOR：移除或根本性重定义现有原则（需充分讨论）。

**修订流程**：
1. 提交修订提案，说明受影响原则、动机与迁移影响。
2. 由至少 1 名维护者完成合规审查并批准后合并。
3. 合并时必须同步更新 `Last Amended` 日期与版本号。

**合规审查要求**：
- 规格阶段（`spec.md`）：明确是否涉及组件抽象、RBAC 路由、移动端适配、写操作边界。
- 计划阶段（`plan.md`）：`Constitution Check` 必须列出可验证门禁（类型检查、双端验收、回归范围）。
- 任务阶段（`tasks.md`）：必须包含对应验证任务，确保门禁可执行、可追踪。
- 评审阶段（PR/Code Review）：拒绝违反宪章且无批准豁免的变更。

**Version**: 1.1.1 | **Ratified**: 2026-03-19 | **Last Amended**: 2026-03-26
