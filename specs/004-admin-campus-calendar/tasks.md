---
description: "Task list for 园区管理与日历维护 (004-admin-campus-calendar)"
---

# Tasks: 园区管理与日历维护

**Input**: Design documents from `/specs/004-admin-campus-calendar/`  
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/admin-campus.md](./contracts/admin-campus.md), [quickstart.md](./quickstart.md)

**Tests**: 规格未要求 TDD；质量门禁为 `npx tsc --noEmit` 与 `npm run lint`（见 Polish 阶段）。

**Organization**: 按用户故事分段，便于独立实现与验收。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、不依赖未完成的同阶段任务）
- **[Story]**: 仅用户故事阶段使用 `[US1]` / `[US2]` / `[US3]`
- 描述中须含确切文件路径

## Path Conventions

单仓前端：`src/` 为应用根目录（见 [plan.md](./plan.md)）。

---

## Phase 1: Setup（共享准备）

**Purpose**: 开工前对齐文档与分支，无新建工程。

- [x] T001 Read `specs/004-admin-campus-calendar/plan.md`, `specs/004-admin-campus-calendar/spec.md`, and `specs/004-admin-campus-calendar/contracts/admin-campus.md` to lock scope before implementation

---

## Phase 2: Foundational（阻塞所有用户故事）

**Purpose**: 通用组件与 API 层必须先就绪。

**⚠️ CRITICAL**: 未完成本阶段前不得开始用户故事实现。

- [x] T002 [P] Add optional `onEmptyCellClick?: (date: string) => void` and clickable empty-day affordance in `src/components/HorizontalCalendar.tsx`
- [x] T003 [P] Add campus DTO types (`Campus`, calendar row, summary, enums) in `src/types/campus.ts` per `specs/004-admin-campus-calendar/data-model.md`
- [x] T004 Extend `campusApi` in `src/services/adminApi.ts` with `createCampus`, `updateCampus`, `upsertCalendarDay` and typed responses for `getList` / `getDetail` / `getCalendar` importing `src/types/campus.ts` (depends on T003)

**Checkpoint**: API 与空日回调可用；可开始 US1/US2/US3 编码。

---

## Phase 3: User Story 1 - 列表侧编辑与查看园区 (Priority: P1) 🎯 MVP

**Goal**: 操作栏「查看 / 编辑」；查看只读详情；编辑侧栏 `updateCampus`；列表移动端卡片。

**Independent Test**: 仅列表 + 详情页 + 编辑抽屉：打开 `/campus`，查看跳转只读详情，编辑保存后列表或详情数据更新。

### Implementation for User Story 1

- [x] T005 [US1] Implement `src/pages/campus/EditCampusDrawer.tsx` (antd Form, `useIsMobile` drawer width, `campusApi.updateCampus`, invalidate `['campus','list']` and `['campus','detail', id]`)
- [x] T006 [P] [US1] Adjust `src/pages/campus/Detail.tsx` so read-only fields match `specs/004-admin-campus-calendar/data-model.md` (DescriptionBlock / labels as needed)
- [x] T007 [US1] Update `src/pages/campus/List.tsx` list mode: actions「查看」→ `Link` to `/campus/:id`,「编辑」→ open `EditCampusDrawer`; add `renderMobileCard` on `ListPageShell`; remove obsolete action links superseded by Segmented calendar (prepare for US2)

**Checkpoint**: US1 可独立演示与验收。

---

## Phase 4: User Story 2 - 按月日历查看园区日程 (Priority: P2)

**Goal**: 同页 `Segmented` 列表/日历；默认当月区间；`FilterBar` + `ResponsiveDateRangePicker`；园区 `Select`；`getCalendar` 驱动 `HorizontalCalendar`；停用时 Alert。

**Independent Test**: 不切写接口：选园区与月份后，月视图格子与后台 `list` / `status_desc` / `type_desc` 一致。

### Implementation for User Story 2

- [x] T008 [US2] Add calendar mode shell in `src/pages/campus/List.tsx`: `Segmented` (`list` | `calendar`), campus `Select` (options from `campusApi.getList`), `FilterBar` + `ResponsiveDateRangePicker`, default `dayjs().startOf('month')`–`endOf('month')`, persist filters with `sessionStorage` key `campus-list-state`
- [x] T009 [US2] In `src/pages/campus/List.tsx` calendar mode, add `useQuery` for `campusApi.getCalendar` with `campus_id`, `startDate`, `endDate`; build `dates[]` and `byDate` map; show `Alert` when response `campus.status` indicates disabled
- [x] T010 [US2] Render `src/components/HorizontalCalendar.tsx` in calendar mode from `src/pages/campus/List.tsx` with `renderItem` showing each day rule (`status_desc`, `type_desc`, `reason`); pass `loading` / `error` from query
- [x] T011 [US2] Replace standalone calendar entry with redirect: update `src/pages/campus/Calendar.tsx` to `Navigate` to `/campus` (replace) per `specs/004-admin-campus-calendar/research.md`

**Checkpoint**: US1 + US2 同时可用；日历只读展示完整。

---

## Phase 5: User Story 3 - 某日规则的查看、编辑与新增 (Priority: P3)

**Goal**: 点击卡片或空日 → `Modal` 表单；取消 / 保存；`upsertCalendarDay`；刷新日历查询。

**Independent Test**: 在日历上打开一日、修改说明、保存后月视图更新；空日点击创建新规则。

### Implementation for User Story 3

- [x] T012 [US3] Implement `src/pages/campus/CampusCalendarDayModal.tsx` (fields: `status`, `type`, `reason` max 255, `allow_types` when LIMITED; `useIsMobile` modal width; `campusApi.upsertCalendarDay`; cancel closes without submit)
- [x] T013 [US3] Wire `onItemClick` / `onEmptyCellClick` from `HorizontalCalendar` in `src/pages/campus/List.tsx` to modal state (`campus_id`, `date`, initial values); on success close modal and invalidate calendar (and list if needed) queries

**Checkpoint**: 三个用户故事均可独立验收；全链路闭环。

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 质量门禁与手工验收。

- [x] T014 Run `npx tsc --noEmit` and `npm run lint` at repository root `/Users/youngzx/Desktop/zhua3-pc`
- [x] T015 [P] Execute manual checks in `specs/004-admin-campus-calendar/quickstart.md` (desktop + 375px width)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1** → **Phase 2** → **Phase 3 (US1)** → **Phase 4 (US2)** → **Phase 5 (US3)** → **Phase 6**
- **US3** 依赖 **US2**（日历组件与查询已存在于 `src/pages/campus/List.tsx`）

### User Story Dependencies

| Story | 依赖 |
|-------|------|
| US1 | Phase 2 完成 |
| US2 | Phase 2 + US1（`List.tsx` 共用；可先合 US2 再 US1 会冲突，建议顺序 US1 → US2） |
| US3 | US2 完成 |

### Parallel Opportunities

- **Phase 2**: T002 与 T003 并行；T004 在 T003 之后。
- **US1**: T005 与 T006 并行；T007 在 T005 之后（列表引用抽屉）。
- **Polish**: T015 可在 T014 通过后与文档核对并行（不同活动）。

---

## Parallel Example: User Story 1

```bash
# After Phase 2, launch in parallel:
Task T005: Implement src/pages/campus/EditCampusDrawer.tsx
Task T006: Adjust src/pages/campus/Detail.tsx

# Then sequential:
Task T007: Update src/pages/campus/List.tsx
```

---

## Parallel Example: User Story 2

```bash
# Sequential inside List.tsx (single file):
Task T008 → T009 → T010

# T011 can follow T008 or any time after Phase 2 (separate file):
Task T011: Update src/pages/campus/Calendar.tsx
```

---

## Implementation Strategy

### MVP First（仅 US1）

1. Phase 1 + Phase 2  
2. Phase 3（US1）  
3. **STOP**：按 US1 Independent Test 验收  

### Incremental Delivery

1. Foundation → US1（列表编辑）→ 发布/演示 MVP  
2. + US2（日历只读）→ 演示  
3. + US3（Modal 维护）→ 完整规格  

### Task Count Summary

| 阶段 | 任务数 |
|------|--------|
| Phase 1 Setup | 1 |
| Phase 2 Foundational | 3 |
| Phase 3 US1 | 3 |
| Phase 4 US2 | 4 |
| Phase 5 US3 | 2 |
| Phase 6 Polish | 2 |
| **Total** | **15** |

| User Story | 任务数 |
|------------|--------|
| US1 | 3（T005–T007） |
| US2 | 4（T008–T011） |
| US3 | 2（T012–T013） |

---

## Notes

- 规格 **FR-010 新建园区**：若产品需要列表「新建」按钮，在 `EditCampusDrawer.tsx` 增加 create 模式并调用 `campusApi.createCampus`，作为 US1 扩展；当前任务集未强制包含。  
- `.specify/extensions.yml` 不存在，无 extension hooks。
