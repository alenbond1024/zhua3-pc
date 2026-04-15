# Tasks: PC 后台管理系统（只读列表与详情）

**Input**: Design documents from `/specs/001-pc-admin-backend/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: 规格未要求 TDD 或显式测试任务，故未包含测试阶段。

**Organization**: 按用户故事分组，便于独立实现与验收。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（US1, US2, US3）
- 描述中含具体文件路径

## Path Conventions

- 单仓库前端：`src/` 在仓库根目录；页面 `src/pages/`，组件 `src/components/`，服务 `src/services/`，类型 `src/types/`，路由 `src/router/`

---

## Phase 1: Setup（共享基础设施）

**Purpose**: 项目初始化与依赖、目录结构

- [x] T001 Create directory structure per plan.md: src/pages/daycare-order, training-order, membership-order, pickup-calendar, sku, spu, dog-memberships, campus, coupon, users; src/components; src/services; src/types; src/router
- [x] T002 Install dependencies: react-router-dom, antd, @tanstack/react-query (pnpm add react-router-dom antd @tanstack/react-query)
- [x] T003 [P] Add .env.development with VITE_ADMIN_API_BASE (default from ADMIN-API-REFERENCE.md) and ensure quickstart.md reflects env usage

---

## Phase 2: Foundational（阻塞性前置）

**Purpose**: 所有用户故事依赖的布局、路由、API 封装、Query 提供方；未完成前不得开始 US1/US2/US3

- [x] T004 Implement fetch wrapper in src/services/api.ts: base URL from import.meta.env.VITE_ADMIN_API_BASE, POST JSON, parse response, on errCode/errMsg or non-2xx throw or return error for TanStack Query
- [x] T005 Implement admin API methods in src/services/adminApi.ts: getList/getDetail (and getCalendar for campus) for all 10 cloud objects per contracts/admin-api.md (admin-daycare-order, admin-training-order, admin-membership-order, admin-pickup-calendar, admin-sku, admin-spu, admin-dog-memberships, admin-campus, admin-coupon, admin-users)
- [x] T006 [P] Add shared types in src/types/ for API: ListResponse<T>, ApiError, and optional entity types (Order, Sku, User, etc.) aligned with data-model.md and contracts
- [x] T007 Create layout with sidebar in src/components/Layout.tsx: 10 items in doc order (日托订单→训犬订单→会员订单→接送日历→SKU→SPU→金爪会员管理→园区调整→优惠券管理→用户管理), content area for router outlet
- [x] T008 Configure router in src/router/index.tsx: routes for each module list + detail (and campus calendar where applicable), lazy-loaded page components
- [x] T009 Wrap app with QueryClientProvider and Layout+Router in src/App.tsx and src/main.tsx so sidebar and outlet render

**Checkpoint**: 可打开应用、侧栏可点、路由切换正常、API 封装可被页面调用；此后可开始 US1/US2/US3

---

## Phase 3: User Story 1 - 按侧边栏浏览并查看各模块列表 (Priority: P1) MVP

**Goal**: 10 个模块均有列表页，支持分页与（若支持）日期/条件筛选；列表错误时展示可理解提示。

**Independent Test**: 打开后台 → 点击侧边栏任一模块 → 看到对应列表与分页；改日期或筛选后列表刷新；接口报错时页面显示错误信息。

### Implementation for User Story 1

- [x] T010 [P] [US1] Implement 日托订单 list page in src/pages/daycare-order/List.tsx: useQuery getList, Table, Pagination, startDate/endDate filters (YYYY-MM-DD), error and empty state
- [x] T011 [P] [US1] Implement 训犬订单 list page in src/pages/training-order/List.tsx: useQuery getList, Table, Pagination, startDate/endDate, error and empty state
- [x] T012 [P] [US1] Implement 会员订单 list page in src/pages/membership-order/List.tsx: useQuery getList, Table, Pagination, startDate/endDate, error and empty state
- [x] T013 [P] [US1] Implement 接送日历 list page in src/pages/pickup-calendar/List.tsx: useQuery getList, Table, Pagination, startDate/endDate, error and empty state (no detail link)
- [x] T014 [P] [US1] Implement SKU list page in src/pages/sku/List.tsx: useQuery getList, Table, Pagination, campus_id/category/service_type filters, error and empty state
- [x] T015 [P] [US1] Implement SPU list page in src/pages/spu/List.tsx: useQuery getList, Table, Pagination, category/serviceType filters, error and empty state
- [x] T016 [P] [US1] Implement 金爪会员 list page in src/pages/dog-memberships/List.tsx: useQuery getList, Table, Pagination, error and empty state
- [x] T017 [P] [US1] Implement 园区 list page in src/pages/campus/List.tsx: useQuery getList, Table, Pagination, error and empty state
- [x] T018 [P] [US1] Implement 优惠券 list page in src/pages/coupon/List.tsx: useQuery getList, Table, Pagination, startDate/endDate, error and empty state
- [x] T019 [P] [US1] Implement 用户 list page in src/pages/users/List.tsx: useQuery getList, Table, Pagination, error and empty state

**Checkpoint**: 10 个模块列表均可从侧栏进入并独立验收；分页与筛选生效；错误与空态有展示。

---

## Phase 4: User Story 2 - 从列表进入并查看详情 (Priority: P1)

**Goal**: 除接送日历外 9 个模块均有详情页；园区含 getCalendar 视图；详情错误时展示可理解提示。

**Independent Test**: 在任一类表点击记录进入详情 → 展示该条详情；详情接口失败时显示错误信息。

### Implementation for User Story 2

- [x] T020 [P] [US2] Implement 日托订单 detail page in src/pages/daycare-order/Detail.tsx: useQuery getDetail(order_id), display order + appointment if present, error state
- [x] T021 [P] [US2] Implement 训犬订单 detail page in src/pages/training-order/Detail.tsx: useQuery getDetail(order_id), display order, error state
- [x] T022 [P] [US2] Implement 会员订单 detail page in src/pages/membership-order/Detail.tsx: useQuery getDetail(order_id), display order, error state
- [x] T023 [P] [US2] Implement SKU detail page in src/pages/sku/Detail.tsx: useQuery getDetail(sku_id), display sku + pricingRules + serviceCategoryGroup, error state
- [x] T024 [P] [US2] Implement SPU detail page in src/pages/spu/Detail.tsx: useQuery getDetail(spu_id), display spu, error state
- [x] T025 [P] [US2] Implement 金爪会员 detail page in src/pages/dog-memberships/Detail.tsx: useQuery getDetail(dog_membership_id), display dogMembership + dog + plan, error state
- [x] T026 [P] [US2] Implement 园区 detail page in src/pages/campus/Detail.tsx: useQuery getDetail(campus_id), display campus, error state
- [x] T027 [P] [US2] Implement 园区日历 view in src/pages/campus/Calendar.tsx: useQuery getCalendar(campus_id?, startDate?, endDate?), display list, error state
- [x] T028 [P] [US2] Implement 优惠券 detail page in src/pages/coupon/Detail.tsx: useQuery getDetail(reservation_id), display reservation + entitlements + entitlementLogs, error state
- [x] T029 [P] [US2] Implement 用户 detail page in src/pages/users/Detail.tsx: useQuery getDetail(user_id), display user, error state

**Checkpoint**: 9 个模块详情 + 园区日历均可从列表或路由进入并独立验收；错误态有展示。

---

## Phase 5: User Story 3 - 侧边栏顺序与模块一致性 (Priority: P2)

**Goal**: 侧边栏顺序与文档一致；各页仅包含查询、筛选、分页与详情跳转，无新增/编辑/删除入口。

**Independent Test**: 对照文档确认侧栏 10 项顺序与名称；确认无写操作按钮或流程。

### Implementation for User Story 3

- [x] T030 [US3] Verify sidebar order and labels in src/components/Layout.tsx per ADMIN-API-REFERENCE.md; ensure no add/edit/delete buttons or routes in src/pages/ and src/components/

**Checkpoint**: 侧栏顺序与名称正确；全站仅只读能力。

---

## Phase 6: Polish & Cross-Cutting

**Purpose**: 错误展示统一、空态统一、快速开始可验证

- [x] T031 [P] Ensure unified error display (e.g. Ant Design message/alert) for list and detail across src/pages/ and src/components/ per FR-004
- [x] T032 [P] Ensure empty state "暂无数据" (or equivalent) for all list tables when list.length === 0
- [x] T033 Run quickstart.md: pnpm install, pnpm dev, open browser and verify one list + one detail flow

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup**: 无依赖，可立即开始
- **Phase 2 Foundational**: 依赖 Setup 完成；**阻塞**所有用户故事
- **Phase 3 US1**: 依赖 Foundational；可与 US2 并行（若人力允许）或先做 US1 再 US2
- **Phase 4 US2**: 依赖 Foundational；列表页需在进入详情前存在（通常 US1 先做）
- **Phase 5 US3**: 依赖 Layout 已存在，可与 US1/US2 收尾重叠
- **Phase 6 Polish**: 依赖主要页面已实现

### User Story Dependencies

- **US1 (P1)**: 仅依赖 Foundational；无其他故事依赖
- **US2 (P1)**: 依赖 Foundational；依赖 US1 列表页提供详情入口（或直接通过 URL 测详情）
- **US3 (P2)**: 依赖 Layout 与各页已存在，用于核对顺序与只读

### Parallel Opportunities

- T003 可与 T001/T002 并行
- T006 可与 T004/T005 并行
- T010–T019（US1 的 10 个列表页）可并行
- T020–T029（US2 的 10 个详情/日历页）可并行
- T031、T032 可并行

---

## Implementation Strategy

### MVP First（仅 User Story 1）

1. 完成 Phase 1 Setup  
2. 完成 Phase 2 Foundational  
3. 完成 Phase 3 User Story 1（10 个列表页）  
4. **停步验收**: 从侧栏进入各模块看列表、分页、筛选、错误与空态  
5. 可演示/部署

### Incremental Delivery

1. Setup + Foundational → 基础可用  
2. 完成 US1 → 独立验收 → 演示（MVP）  
3. 完成 US2 → 独立验收 → 演示  
4. 完成 US3 → 核对侧栏与只读  
5. Polish → 错误与空态统一、quickstart 通过  

### Parallel Team

- 多人时：一起完成 Setup + Foundational 后，可分工并行实现 10 个列表页（US1）或 10 个详情/日历页（US2），每人负责若干模块。

---

## Notes

- [P] 任务为不同文件、无未完成依赖时可并行
- [Story] 标签便于追溯用户故事
- 规格未要求测试任务，未包含单元/契约测试；后续可补 Vitest + RTL
- 每任务或逻辑组完成后建议提交
- 在任意 Checkpoint 可停步做独立验收
