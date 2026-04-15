# Implementation Plan: Admin Mobile Parity and Chinese Calendar Months

**Branch**: `005-mobile-admin-parity` | **Date**: 2026-03-22 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/005-mobile-admin-parity/spec.md`

## Summary

对后台**全部列表与详情**做移动端一致性梳理与补齐，交互与布局以**日托订单**（`daycare-order`）为参照，遵守仓库 constitution（768px 断点、`FilterBar` / `ListPageShell` + `renderMobileCard` / `DescriptionBlock` / `useIsMobile` 等）。对仍使用桌面双月 `RangePicker` 或未提供移动卡片的页面进行改造；对自定义表格页面（如管理员）按同一标准补移动体验。

**中文月份**：在应用入口为 **dayjs** 设置 `zh-cn` locale（当前仅有 antd `zhCN`，dayjs 默认为英文会导致日历面板月份为英文）。详见 [research.md](./research.md)。

**审计**：维护 [data-model.md](./data-model.md) 中的模块清单与状态，直至全部 `pass` 或已批准例外。

## Technical Context

**Language/Version**: TypeScript 5.x  
**Primary Dependencies**: React 18, Vite 5, Ant Design 6, TanStack Query, react-router-dom (Hash), dayjs  
**Storage**: 无本地业务持久化；列表筛选可按模块使用 `sessionStorage`（`{module}-list-state`），与 constitution 一致  
**Testing**: `npx tsc --noEmit`、`npm run lint`；移动端以浏览器设备模拟（如 375px）手工验收  
**Target Platform**: 现代浏览器（PC + 移动端 Web）  
**Project Type**: 单仓库 SPA（后台管理前端）  
**Performance Goals**: 无新增量化指标；保持现有列表/详情首屏与交互流畅度，不引入明显重渲染  
**Constraints**: 不改变 Admin API 契约；桌面端 ≥768px 行为无回归；移动端无主要工作区横向溢出（constitution）  
**Scale/Scope**: 约 11 个列表入口 + 9 个详情路由（见 [data-model.md](./data-model.md)）；日历类组件与全站 DatePicker 行为统一

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 状态 | 说明 |
|------|------|------|
| I. 组件化优先 | **通过** | 日期区间复用 `ResponsiveDateRangePicker`；重复逻辑优先收入 `ListPageShell` 或共享组件而非复制 |
| II. 双端范式 | **通过** | 断点 768px、`useIsMobile`；参照 daycare-order；详见 [contracts/ui-mobile-parity.md](./contracts/ui-mobile-parity.md) |
| III. Remote-Only | **通过** | 仅 UI/交互；不引入本地业务存储 |
| IV. RBAC | **通过** | 不新增路由权限模型；不改 `RouteAccessGuard` |
| V. 只读优先 | **通过** | 本迭代为布局/交互一致性；写操作组件顺带统一 Drawer/Modal 宽度即可 |

**Post-design 复核**：研究结论与契约与 constitution 一致，**无违规**，无需填写 Complexity Tracking。

## Project Structure

### Documentation (this feature)

```text
specs/005-mobile-admin-parity/
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1（审计逻辑模型）
├── quickstart.md        # Phase 1（验证步骤）
├── contracts/
│   ├── README.md
│   └── ui-mobile-parity.md
└── tasks.md             # 由 /speckit.tasks 生成（非本命令产出）
```

### Source Code (repository root)

```text
src/
├── hooks/useIsMobile.ts
├── components/
│   ├── FilterBar.tsx
│   ├── ListPageShell.tsx      # 内含 RangePicker：移动端策略见 research
│   ├── MobileCardList.tsx
│   ├── ResponsiveDateRangePicker.tsx
│   ├── HorizontalCalendar.tsx
│   └── Layout.tsx
├── pages/
│   ├── daycare-order/         # 参照实现
│   ├── training-order/
│   ├── membership-order/
│   ├── pickup-calendar/
│   ├── sku/ spu/
│   ├── dog-memberships/
│   ├── campus/
│   ├── coupon/
│   ├── admins/                # 非 ListPageShell，须单独审计
│   └── users/
├── App.tsx                    # ConfigProvider + 建议增加 dayjs locale
├── main.tsx
├── router/index.tsx
├── services/adminApi.ts
└── config/adminMenuRegistry.ts
```

**Structure Decision**: 单仓 `src/` 前端；本功能只触及 `App.tsx`/`main.tsx`、共享组件与各 `pages/**` 的展示与交互，不新增后端目录。

## Complexity Tracking

> 无 constitution 违规需豁免；本表留空。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Phase 0 & Phase 1 产出状态

| 产出物 | 路径 | 状态 |
|--------|------|------|
| Research | [research.md](./research.md) | 已完成 |
| Data model（审计） | [data-model.md](./data-model.md) | 已完成 |
| UI 契约 | [contracts/ui-mobile-parity.md](./contracts/ui-mobile-parity.md) | 已完成 |
| Quickstart | [quickstart.md](./quickstart.md) | 已完成 |
| Agent context | `.cursor/rules` 或脚本指定文件 | 由 `update-agent-context.sh` 更新 |

## Phase 2

实现任务分解与排期由 **`/speckit.tasks`** 生成 `tasks.md`；本命令**不**生成 `tasks.md`。
