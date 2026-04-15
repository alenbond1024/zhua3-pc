# Implementation Plan: 园区管理与日历维护

**Branch**: `004-admin-campus-calendar` | **Date**: 2026-03-21 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/004-admin-campus-calendar/spec.md`

**Note**: 本文件由 `/speckit.plan` 生成；执行任务见后续 `/speckit.tasks` 的 `tasks.md`。

## Summary

在现有 `src/pages/campus` 模块上补齐：**列表操作栏「查看 / 编辑」**（查看沿用/强化只读详情，编辑用侧栏表单调用 `updateCampus`）；**列表页内「列表 / 日历」分段切换**（对齐 `pickup-calendar/List.tsx` 的 Segmented + `FilterBar` + `HorizontalCalendar` 节奏），日历默认当月 `startOf('month')`～`endOf('month')`；**单日规则**用独立 Modal（取消/保存）调用 `upsertCalendarDay`，有则编辑、无则点击空日格新增。  
服务端约定见 [contracts/admin-campus.md](./contracts/admin-campus.md)；类型与校验见 [data-model.md](./data-model.md)。研究结论见 [research.md](./research.md)。

## Technical Context

**Language/Version**: TypeScript 5.x  
**Primary Dependencies**: React 18, Vite 5, Ant Design, TanStack Query, react-router-dom (Hash), dayjs  
**Storage**: 无本地业务持久化；可选 `sessionStorage` 恢复园区列表/日历筛选状态（key 建议 `campus-list-state`，与 constitution 一致）  
**Testing**: `npm test`、`npm run lint`、`npx tsc --noEmit`（项目质量门禁）  
**Target Platform**: PC 与移动浏览器（768px 断点，`useIsMobile`）  
**Project Type**: 单仓前端 Admin（`src/pages` + `src/services/adminApi.ts`）  
**Performance Goals**: 日历模式单月查询 `list` 体量小；可与接送日历类似使用较大 `pageSize` 或仅传当月起止日期单次拉取  
**Constraints**: 仅通过 `adminApi` 调用云对象；写操作独立 Drawer/Modal；移动端 Drawer `width="100%"`、Modal `width="90%"`  
**Scale/Scope**: 园区数量少；日历按月起止日期查询；1 个模块内列表+日历+2 个写接口

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结论 |
|------|------|
| I. 组件化优先 | **通过**。空日点击为通用日历能力：在 `HorizontalCalendar` 增加可选 `onEmptyCellClick(date)`，避免园区页单独复制网格。单日编辑 Modal 放 `src/pages/campus/CampusCalendarDayModal.tsx`（或同级命名），与列表页通过状态挂载。 |
| II. 双端范式 | **通过**。`EditCampusDrawer`、`CampusCalendarDayModal` 使用 `useIsMobile` 调整宽度；列表补 `renderMobileCard`。 |
| III. 数据流单向 | **通过**。TanStack Query + `campusApi.*`，变更后 `invalidateQueries`。 |
| IV. 权限路由 | **通过**。沿用已注册 `/campus` 菜单与路由；不新增无后端路由的菜单项。 |
| V. 只读优先 / 写操作独立 | **通过**。编辑园区、编辑日历日为独立 Drawer/Modal，由列表页状态控制开关。 |

**Phase 1 后复核**：契约与 data-model 不改变上述结论。

## Project Structure

### Documentation (this feature)

```text
specs/004-admin-campus-calendar/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── admin-campus.md
├── spec.md
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

```text
src/
├── components/
│   └── HorizontalCalendar.tsx    # 可选扩展：onEmptyCellClick
├── pages/
│   └── campus/
│       ├── List.tsx                # Segmented 列表/日历、操作栏、挂载 Drawer/Modal
│       ├── Detail.tsx              # 保持只读详情（查看可导航至此或 Drawer 内嵌 DescriptionBlock）
│       ├── Calendar.tsx            # 合并入 List 日历时可删或重定向（见 research）
│       ├── EditCampusDrawer.tsx    # 新建：编辑园区
│       └── CampusCalendarDayModal.tsx  # 新建：单日 upsert
├── services/
│   └── adminApi.ts                 # campusApi：createCampus / updateCampus / upsertCalendarDay / 响应类型
├── types/                          # 可选：campus.ts 类型导出
└── config/
    └── adminMenuRegistry.ts        # 已有园区项，一般无需改
```

**Structure Decision**：单项目前端；所有实现落在 `src/pages/campus` 与 `adminApi.campusApi`，通用日历交互扩展 `HorizontalCalendar`。

## Complexity Tracking

> 无宪法违规，本表留空。

## Phase 0 & 1 产出索引

| 文档 | 说明 |
|------|------|
| [research.md](./research.md) | 路由合并、空日点击、默认园区与 enums 来源等决策 |
| [data-model.md](./data-model.md) | Campus / CampusCalendar 字段与校验 |
| [contracts/admin-campus.md](./contracts/admin-campus.md) | 云对象方法名与请求响应形状 |
| [quickstart.md](./quickstart.md) | 本地联调与验收步骤 |

---

**Phase 2**：由 `/speckit.tasks` 生成 `tasks.md`（本命令不创建）。
