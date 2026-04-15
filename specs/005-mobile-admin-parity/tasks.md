# Tasks: Admin Mobile Parity and Chinese Calendar Months

**Input**: Design documents from `/specs/005-mobile-admin-parity/`  
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

**Tests**: 规格未要求自动化测试；验证以 `npx tsc --noEmit`、`npm run lint` 与 [quickstart.md](./quickstart.md) 手工步骤为准。

**Organization**: 按用户故事（spec 优先级）分组，便于独立实现与验收。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无未完成依赖）
- **[Story]**: 对应 spec 中的 User Story（US1–US4）
- 描述中须含**确切文件路径**

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 建立可跟踪的审计工件，与规格 FR-005 对齐。

- [x] T001 Create `specs/005-mobile-admin-parity/audit-checklist.md` with one row per module in `specs/005-mobile-admin-parity/data-model.md` (columns: moduleId, list status, detail status, notes)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 全站日期中文与共享列表壳的移动端日期行为；**完成前不得认为任意用户故事已验收**。

**⚠️ CRITICAL**: User Story 的列表/日期相关任务依赖本阶段。

- [x] T002 Import `dayjs/locale/zh-cn` and call `dayjs.locale('zh-cn')` in `src/main.tsx` before rendering (fixes Ant Design `DatePicker` month headers per [research.md](./research.md))
- [x] T003 In `src/components/ListPageShell.tsx`, render `ResponsiveDateRangePicker` instead of `DatePicker.RangePicker` when `useIsMobile()` is true for the built-in `dateRange` / `onDateChange` header block

**Checkpoint**: 全局日历月份为中文；使用 `ListPageShell` 内置日期头的列表在移动端为单月区间交互。

---

## Phase 3: User Story 1 — 后台列表在手机上可用 (Priority: P1) 🎯 MVP

**Goal**: 所有 `ListPageShell` 列表提供 `renderMobileCard`（参照 `src/pages/daycare-order/List.tsx`）；带筛选日期区间的页面在 FilterBar 内使用 `ResponsiveDateRangePicker`；自定义表格的 `admins` 列表达到等价的移动可用性。

**Independent Test**: 375px 下打开各列表：筛选抽屉可用、主区域无灾难性横向溢出、记录以卡片或约定方式可操作；与日托订单列表对比。

### Implementation for User Story 1

- [x] T004 [P] [US1] Add `renderMobileCard` and replace FilterBar `DatePicker.RangePicker` with `ResponsiveDateRangePicker` for `dateRange` in `src/pages/training-order/List.tsx`
- [x] T005 [P] [US1] Replace FilterBar `DatePicker.RangePicker` with `ResponsiveDateRangePicker` for `dateRange` in `src/pages/membership-order/List.tsx` (retain existing `renderMobileCard`)
- [x] T006 [P] [US1] Add `renderMobileCard` to `src/pages/coupon/List.tsx` aligned with daycare-order card fields and actions
- [x] T007 [P] [US1] Add `renderMobileCard` to `src/pages/sku/List.tsx`
- [x] T008 [P] [US1] Add `renderMobileCard` to `src/pages/spu/List.tsx`
- [x] T009 [P] [US1] Add `renderMobileCard` to `src/pages/dog-memberships/List.tsx`
- [x] T010 [P] [US1] Add `renderMobileCard` to `src/pages/users/List.tsx`
- [x] T011 [US1] Implement mobile-friendly list UI for `src/pages/admins/List.tsx` (card list or equivalent + `FilterBar` bottom drawer + `Modal` widths via `useIsMobile` per constitution)

**Checkpoint**: 除已具备移动卡片的参照页（daycare-order、campus、pickup-calendar 等）外，上述缺口列表均达到可抽检的移动端体验。

---

## Phase 4: User Story 2 — 详情与弹层在手机上可用 (Priority: P2)

**Goal**: 各模块 `Detail.tsx` 使用响应式详情块；所有业务 `Drawer`/`Modal` 在 `<768px` 为全宽或约 90% 宽（与 constitution、日托订单一致）。

**Independent Test**: 375px 下打开详情、触发编辑/改价/预约等弹层，可读且无桌面固定宽度导致的不可用。

### Implementation for User Story 2 — Detail pages

- [x] T012 [P] [US2] Mobile audit: `DescriptionBlock` / layout + any page-level overlays in `src/pages/daycare-order/Detail.tsx`
- [x] T013 [P] [US2] Same for `src/pages/training-order/Detail.tsx`
- [x] T014 [P] [US2] Same for `src/pages/membership-order/Detail.tsx`
- [x] T015 [P] [US2] Same for `src/pages/sku/Detail.tsx`
- [x] T016 [P] [US2] Same for `src/pages/spu/Detail.tsx`
- [x] T017 [P] [US2] Same for `src/pages/dog-memberships/Detail.tsx`
- [x] T018 [P] [US2] Same for `src/pages/campus/Detail.tsx`
- [x] T019 [P] [US2] Same for `src/pages/coupon/Detail.tsx`
- [x] T020 [P] [US2] Same for `src/pages/users/Detail.tsx`

### Implementation for User Story 2 — Drawers and modals

- [x] T021 [P] [US2] Apply `useIsMobile` to `Drawer` width (and form layout if needed) in `src/pages/sku/EditSkuDrawer.tsx`
- [x] T022 [P] [US2] Same for `src/pages/spu/EditSpuDrawer.tsx`
- [x] T023 [P] [US2] Same for `Drawer` and inner `Modal` in `src/pages/coupon/EditCouponDrawer.tsx`
- [x] T024 [P] [US2] Same for `src/pages/daycare-order/EditAppointmentDrawer.tsx` and `src/pages/daycare-order/EditPriceModal.tsx`
- [x] T025 [P] [US2] Same for `src/pages/training-order/EditTrainingModal.tsx` and `src/pages/training-order/EditPriceModal.tsx`
- [x] T026 [P] [US2] Same for `src/pages/membership-order/EditExpiryDrawer.tsx` and `src/pages/membership-order/EditPriceModal.tsx`
- [x] T027 [P] [US2] Same for `src/pages/users/EditUserDrawer.tsx`
- [x] T028 [P] [US2] Same for `src/pages/campus/EditCampusDrawer.tsx` and `src/pages/campus/CampusCalendarDayModal.tsx`
- [x] T029 [US2] Same for `Drawer` in `src/pages/pickup-calendar/List.tsx` and `Modal` in `src/pages/pickup-calendar/PickupSlotModal.tsx`

**Checkpoint**: 全部分发详情路由与主要编辑弹层在移动端可完成主路径操作。

---

## Phase 5: User Story 3 — 日历类控件移动标准 + 中文月份 (Priority: P2)

**Goal**: 窄屏下日期区间与日托订单一致；全站日历面板月份为中文（T002 基础上抽检补漏）。

**Independent Test**: [quickstart.md](./quickstart.md) 第 1、2 节；对比 `src/pages/daycare-order/List.tsx` 筛选区。

### Implementation for User Story 3

- [x] T030 [US3] Sweep `src/pages/**` for remaining `DatePicker.RangePicker` in filters/forms that still need `ResponsiveDateRangePicker` on mobile; confirm Chinese month headers on spot-checked `DatePicker` fields (e.g. `src/pages/coupon/EditCouponDrawer.tsx`, `src/pages/daycare-order/EditAppointmentDrawer.tsx`) after T002

**Checkpoint**: 无遗漏的桌面双月区间筛选于窄屏；抽检日历标题为中文。

---

## Phase 6: User Story 4 — 审计覆盖 (Priority: P3)

**Goal**: `audit-checklist.md` 中每个模块标记 `pass` 或已批准 `exception`，满足 spec FR-005 / SC-001 / SC-002。

**Independent Test**: 文档审阅即可；与 `src/router/index.tsx` 路由一致。

### Implementation for User Story 4

- [x] T031 [US4] Mark each module row in `specs/005-mobile-admin-parity/audit-checklist.md` as pass or documented exception; optionally sync summary into `specs/005-mobile-admin-parity/data-model.md`

**Checkpoint**: 审计表完整可追溯。

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 质量门禁与快速开始验证闭环。

- [x] T032 Run `npx tsc --noEmit` and `npm run lint` at repository root `/Users/youngzx/Desktop/zhua3-pc`
- [x] T033 Execute manual validation per `specs/005-mobile-admin-parity/quickstart.md` and record outcome in `specs/005-mobile-admin-parity/audit-checklist.md` Notes column

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 无依赖，可立即开始
- **Phase 2 (Foundational)**: 依赖 Phase 1（审计文件可与 T002 并行启动，但建议先 T001）
- **Phase 3 (US1)**: 依赖 Phase 2 完成（至少 T002–T003）
- **Phase 4 (US2)**: 依赖 Phase 2；与 Phase 3 可并行（不同文件，注意合并冲突）
- **Phase 5 (US3)**: 依赖 Phase 2，并建议在 Phase 3 列表日期改造（T004、T005 等）之后做收尾抽检（T030）
- **Phase 6 (US4)**: 依赖 Phase 3–5 达到可声明完成度
- **Phase 7 (Polish)**: 依赖 Phase 6 或团队约定的代码冻结点

### User Story Dependencies

- **US1**: 在 Phase 2 之后；不依赖 US2/US3/US4
- **US2**: 在 Phase 2 之后；可与 US1 并行
- **US3**: 依赖 T002 与主要列表/表单改造；可与 US2 后期并行
- **US4**: 依赖 US1–US3 的实作结论

### Parallel Opportunities

- **Phase 3**: T004–T010 可多人并行（不同文件）；T011 单独（`admins` 较重）
- **Phase 4**: T012–T028 全部 [P] 可并行；T029 依赖对 pickup 模块的上下文，建议与 List 负责人协调
- **Phase 5**: T030 为单任务，内部可按目录分包检视

---

## Parallel Example: User Story 1

```text
# 可同时开分支处理不同列表页：
Task: "T004 ... src/pages/training-order/List.tsx"
Task: "T006 ... src/pages/coupon/List.tsx"
Task: "T007 ... src/pages/sku/List.tsx"
Task: "T008 ... src/pages/spu/List.tsx"
Task: "T009 ... src/pages/dog-memberships/List.tsx"
Task: "T010 ... src/pages/users/List.tsx"
```

---

## Parallel Example: User Story 2 (Detail wave)

```text
# 九个 Detail 可并行：
Task: "T012 ... src/pages/daycare-order/Detail.tsx"
Task: "T013 ... src/pages/training-order/Detail.tsx"
… through T020
```

---

## Implementation Strategy

### MVP First (User Story 1 + Foundational)

1. Complete Phase 2 (T002–T003) — 中文月份 + 共享列表壳
2. Complete Phase 3 (T004–T011) — 列表移动端闭环
3. **STOP and VALIDATE**: 375px 下列表主路径可用

### Incremental Delivery

1. Foundational → US1 → 演示「后台列表手机可用」
2. US2 → 演示「详情与编辑弹层可用」
3. US3 → 收尾日期控件一致性
4. US4 → 审计签字
5. Polish → 发布前门禁

### Task Count Summary

| Scope | Task IDs | Count |
|-------|-----------|-------|
| Setup | T001 | 1 |
| Foundational | T002–T003 | 2 |
| US1 | T004–T011 | 8 |
| US2 | T012–T029 | 18 |
| US3 | T030 | 1 |
| US4 | T031 | 1 |
| Polish | T032–T033 | 2 |
| **Total** | | **33** |

---

## Notes

- `[P]` 仅当不依赖同阶段未完成任务时标注；`T011`、`T029`、`T030` 为串联或综合任务，未标 `[P]`。
- 若实现中发现某页已与参照一致，在 `audit-checklist.md` 记为 pass 并可在 PR 说明中写「无代码变更」。
- 所有任务描述已含路径，便于 `/speckit.implement` 分派。
