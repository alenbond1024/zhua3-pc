# Tasks: 接送与日托订单日历模式及样式优化

**Input**: Design documents from `/specs/002-orders-calendar-view/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Not requested in spec; no test tasks included.

**Organization**: Tasks grouped by user story for independent implementation and validation.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story (US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- Single project: `src/`, `tests/` at repository root (per plan.md)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm 002 environment and docs; no new dependencies per quickstart.

- [x] T001 Verify 002 design docs and quickstart in specs/002-orders-calendar-view/ (plan.md, research.md, data-model.md, contracts/002-calendar-and-amounts.md)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Sidebar label and shared calendar component required by US1/US2

**Checkpoint**: After this phase, US1 and US2 implementation can start

- [x] T002 [P] Change sidebar label from 「接送日历」 to 「接送订单」 in src/components/Layout.tsx (SIDEBAR_ITEMS)
- [x] T003 Create shared horizontal calendar component in src/components/HorizontalCalendar.tsx: props dates (string[]), byDate (Record<string, unknown[]>), renderItem (item => ReactNode), optional getDetailPath (item => string), loading, error, emptyText; layout horizontal columns per day with header "M月D日" (dayjs), body list or "暂无订单"

---

## Phase 3: User Story 1 - 按月查看日托与接送订单日历 (Priority: P1) — MVP

**Goal**: 日托订单页支持列表/日历切换，日历为横向按天展示；接送订单页默认日历模式并可切换列表；日历中能见“谁/哪条狗/预约”。

**Independent Test**: 打开日托订单 → 切到日历 → 见当月横轴按日订单；打开接送订单 → 默认即日历；某日有多条时能识别用户与狗狗信息。

- [x] T004 [US1] In src/pages/daycare-order/List.tsx add viewMode state 'list' | 'calendar' (default 'list'), toggle UI (e.g. Segmented); calendar mode: request getList with startDate/endDate = applied range or current month, group list by created_at date (YYYY-MM-DD), render HorizontalCalendar with renderItem showing user/dog/预约 (use API fields e.g. user_nickname, dog_name or _id) and getDetailPath to /daycare-order/:id
- [x] T005 [US1] In src/pages/pickup-calendar/List.tsx set initial viewMode to 'calendar'; add list/calendar toggle; calendar mode: request getList with applied date range, group list by date field, render HorizontalCalendar with renderItem for each booking; list mode: keep existing table

**Checkpoint**: User Story 1 deliverable — calendar view for daycare and pickup, pickup default calendar

---

## Phase 4: User Story 2 - 灵活切换视图并保持筛选一致 (Priority: P2)

**Goal**: 列表与日历共用同一筛选条件；切换视图时已选日期范围、订单状态等保持不变，两种视图展示同一组数据。

**Independent Test**: 在日托订单选日期范围与状态 → 切到日历 → 日历仅显示该范围与状态下的订单；在接送订单日历下改日期 → 切回列表 → 列表为同一日期范围。

- [x] T006 [US2] In src/pages/daycare-order/List.tsx and src/pages/pickup-calendar/List.tsx use single applied filter state for both list and calendar; calendar requests use same applied (startDate, endDate, status, etc.) and same queryKey so switching view does not reset filters or data

**Checkpoint**: User Story 2 deliverable — filter consistency across list/calendar

---

## Phase 5: User Story 3 - 订单金额与详情展示更清晰 (Priority: P3)

**Goal**: 日托/训犬/会员三列表“实付金额”列改为 record.pay_amount；日托订单详情用 Descriptions 分组、中文 label、金额与时间格式化。

**Independent Test**: 三列表金额列与 pay_amount 一致；日托详情页信息分块清晰、易核对。

- [x] T007 [P] [US3] Change amount column to use record.pay_amount (not price_snapshot) in src/pages/daycare-order/List.tsx, keep PayAmountCell
- [x] T008 [P] [US3] Change amount column to use record.pay_amount (not price_snapshot) in src/pages/training-order/List.tsx, keep PayAmountCell
- [x] T009 [P] [US3] Change amount column to use record.pay_amount (not price_snapshot) in src/pages/membership-order/List.tsx, keep PayAmountCell
- [x] T010 [US3] Refactor src/pages/daycare-order/Detail.tsx to use Ant Design Descriptions with explicit items and Chinese labels: block "订单基本信息" (order id, type, status, payment status, pay_amount, created_at, etc.), block "关联预约" if appointment (key fields with Chinese labels); format amount and dates (PayAmountCell / dayjs)

**Checkpoint**: User Story 3 deliverable — correct list amount and readable detail

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Empty state, many-items-per-day handling, and validation

- [x] T011 [P] In src/components/HorizontalCalendar.tsx (or pages) add empty-day copy "暂无订单"; for days with many items consider showing first N plus "查看更多" or scroll per column per data-model edge cases
- [x] T012 Run quickstart validation: npm run lint and npm run build from repo root; fix any regressions

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**: No dependencies — start immediately
- **Phase 2**: Depends on Phase 1 — blocks US1/US2
- **Phase 3 (US1)**: Depends on Phase 2 (needs Layout label + HorizontalCalendar)
- **Phase 4 (US2)**: Depends on Phase 3 (builds on same pages)
- **Phase 5 (US3)**: Depends on Phase 2 only (independent: list columns + detail page)
- **Phase 6**: Depends on Phase 3–5 complete

### User Story Dependencies

- **US1 (P1)**: After Phase 2 — no dependency on US2/US3
- **US2 (P2)**: After US1 (same pages, filter consistency)
- **US3 (P3)**: After Phase 2 — independent (different files: three lists + one detail)

### Parallel Opportunities

- T002 and T003 (Phase 2) can run in parallel
- T007, T008, T009 (US3) can run in parallel
- T011 and T012 (Polish) can run in parallel after stories done

---

## Parallel Example: User Story 3

```bash
# Run all three list amount changes in parallel:
Task T007: src/pages/daycare-order/List.tsx pay_amount column
Task T008: src/pages/training-order/List.tsx pay_amount column
Task T009: src/pages/membership-order/List.tsx pay_amount column
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1: T001  
2. Phase 2: T002, T003  
3. Phase 3: T004, T005  
4. **STOP and VALIDATE**: 日托/接送日历与默认接送日历可独立验收  
5. Then add US2 (T006) and US3 (T007–T010), finally Polish (T011–T012)

### Incremental Delivery

1. Phase 1 + 2 → 侧边栏与日历组件就绪  
2. Phase 3 (US1) → 日历模式与默认视图可演示  
3. Phase 4 (US2) → 筛选与视图联动可验证  
4. Phase 5 (US3) → 金额与详情可验收  
5. Phase 6 → 收尾与构建通过  

---

## Notes

- [P] = different files, no ordering dependency
- [USn] = task belongs to that user story for traceability
- Each user story is independently testable per spec
- Commit after each task or logical group
- Paths are under repo root (src/, specs/)
