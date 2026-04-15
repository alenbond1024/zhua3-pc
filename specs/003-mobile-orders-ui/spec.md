# Feature Specification: 移动端适配 — 侧边栏 & 日托订单

**Feature Branch**: `003-mobile-orders-ui`  
**Created**: 2026-03-19  
**Status**: Draft  
**Input**: 帮我把侧边栏和日托订单适配一下移动端，目前有的交互就是筛选/table渲染/侧边栏编辑/详情页面/和改价，这些交互后面可能都会用到其他页面去，所以我希望你现在日托订单这里实现一个移动端的范式，该用组件的用组件，这样方便后面其他页面的移动端实现

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 管理员在移动端通过顶栏汉堡菜单导航各模块 (Priority: P1)

管理员在手机上打开后台，原桌面端固定侧边栏被隐藏，顶部出现包含汉堡图标、系统名、管理员名与退出按钮的导航栏；点击汉堡图标弹出左侧 Drawer 菜单，可跳转至任意模块。

**Why this priority**: 侧边栏是所有页面的核心入口，移动端无法显示 220px 固定侧栏，导航不可用则整个后台在移动端无法使用。

**Independent Test**: 调整浏览器宽度到 < 768px，确认原侧边栏消失、顶部导航栏出现；点击汉堡菜单确认 Drawer 弹出并可正常跳转。

**Acceptance Scenarios**:

1. **Given** 屏幕宽度 < 768px，**When** 访问后台，**Then** 左侧 Sider 隐藏，顶部出现 56px 高度导航栏（汉堡图标 + 标题 + 管理员名/退出）。
2. **Given** 移动端顶栏可见，**When** 点击汉堡图标，**Then** 弹出左侧 Drawer 包含与桌面端相同的菜单项及选中高亮。
3. **Given** Drawer 菜单打开，**When** 点击任意菜单项，**Then** 跳转至对应路由，Drawer 自动关闭。
4. **Given** 屏幕宽度 ≥ 768px，**When** 访问后台，**Then** 固定侧边栏正常显示，与原桌面端完全一致。

---

### User Story 2 - 管理员在移动端查看日托订单卡片列表与筛选 (Priority: P1)

管理员在手机上打开日托订单列表，原 Table 被替换为纵向卡片列表，每张卡片展示狗狗信息、订单/支付状态、金额、时间；筛选区域折叠为"筛选"按钮，点击后从底部弹出 Drawer 进行条件设置。

**Why this priority**: Table 在小屏幕上横向滚动体验极差，卡片列表是移动端订单管理的标准范式，同时为后续所有订单类页面提供可复用组件。

**Independent Test**: 在移动端宽度下打开日托订单列表页，确认卡片布局；点击"筛选"按钮确认底部 Drawer 弹出并可正常设置/查询/重置筛选条件；确认分页（简化版 Pagination）正常工作。

**Acceptance Scenarios**:

1. **Given** 移动端宽度，**When** 打开日托订单列表，**Then** 显示卡片列表（非 Table），每张卡片含：狗狗头像/名、订单状态标签、支付状态标签、订单类型、实付金额、创建时间。
2. **Given** 移动端列表页，**When** 点击"筛选"按钮，**Then** 底部弹出 Drawer，内含垂直布局的筛选表单字段（日期范围、订单ID、状态选择等）及查询/重置按钮。
3. **Given** 筛选 Drawer 打开，**When** 点击"查询"或"重置"，**Then** Drawer 自动关闭并触发列表刷新。
4. **Given** 移动端列表页，**When** 数据超过 pageSize，**Then** 显示简化版分页组件（simple pagination），可正常翻页。

---

### User Story 3 - 管理员在移动端对日托订单执行编辑/改价操作 (Priority: P2)

管理员在移动端卡片列表点击"编辑"或"改价"按钮，编辑抽屉（EditAppointmentDrawer）在移动端全宽展示，改价弹窗（EditPriceModal）自适应屏幕宽度，操作体验良好。

**Why this priority**: 编辑和改价是日托订单主要写操作，移动端操作场景真实存在（如现场操作），但对基础导航与列表查看的依赖使其优先级略低于 P1。

**Independent Test**: 在移动端宽度下点击订单卡片"编辑"按钮，确认 Drawer 全宽弹出、表单可正常填写提交；点击"改价"确认 Modal 宽度自适应且输入框可用。

**Acceptance Scenarios**:

1. **Given** 移动端列表页，**When** 点击某订单卡片的"编辑"，**Then** EditAppointmentDrawer 以 100% 宽度从右侧弹出，表单字段可正常操作。
2. **Given** 移动端列表页，**When** 点击某订单卡片的"改价"（未支付状态），**Then** EditPriceModal 以 ≥ 90% 屏幕宽度弹出，金额输入框正常可用。
3. **Given** 已支付状态订单，**When** 点击"改价"，**Then** toast 提示"已支付状态无法修改订单金额"，不打开 Modal。

---

### User Story 4 - 管理员在移动端查看日托订单详情 (Priority: P2)

管理员点击卡片"查看"进入日托订单详情页，Descriptions 组件在移动端改为单列展示，页面内容垂直滚动，信息完整可读。

**Why this priority**: 详情页为只读展示，移动端适配难度较低，但 2 列 Descriptions 在小屏上字段值极度压缩，影响信息阅读。

**Independent Test**: 在移动端宽度下打开任意日托订单详情页，确认 Descriptions（原 column=2 的区块）变为单列展示。

**Acceptance Scenarios**:

1. **Given** 移动端宽度，**When** 打开日托订单详情页，**Then** 订单信息与关联预约的 Descriptions 自动切换为 1 列显示。
2. **Given** 移动端详情页，**When** 点击"← 日托订单列表"，**Then** 正常返回列表页。

---

### Edge Cases

- 屏幕宽度在 768px 边界附近调整时，Layout/FilterBar/ListPageShell 响应式切换不出现布局抖动。
- 日托订单列表在卡片模式下加载失败时，显示 Alert 错误提示而非白屏。
- 卡片列表为空时显示"暂无数据"提示。
- 编辑 Drawer 在移动端打开后，若 orderId 为 null 则不发起请求，表单展示 loading 后回退正常状态。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系统必须在屏幕宽度 < 768px 时隐藏固定侧边栏，改为顶栏 + 左侧 Drawer 导航，桌面端（≥ 768px）行为不变。
- **FR-002**: `useIsMobile` hook 必须响应窗口 resize 事件，实时返回当前是否为移动端。
- **FR-003**: `FilterBar` 组件必须在移动端自动切换为底部 Drawer 模式，桌面端保持内联 Card 表单；Drawer 内表单字段宽度自动撑满。
- **FR-004**: `MobileCardList` 通用组件必须接受泛型记录列表、renderCard 回调、分页状态，并在移动端渲染为纵向卡片列表 + 简化分页。
- **FR-005**: `ListPageShell` 必须接受 `renderMobileCard` 可选 prop；移动端时使用 `MobileCardList` 替代 Table 渲染，分页、错误展示逻辑不变。
- **FR-006**: `DescriptionBlock` 在 `column` 为数字时必须自动转换为响应式配置（`{ xs: 1, sm: 1, md: column }`），确保移动端单列显示。
- **FR-007**: `EditAppointmentDrawer` 在移动端必须以 `width="100%"` 渲染，桌面端保持 480px。
- **FR-008**: `EditPriceModal` 在移动端必须以 `width="90%"` 渲染，桌面端保持默认宽度。
- **FR-009**: 日托订单 `List.tsx` 必须提供 `renderMobileCard` 实现，卡片内展示狗狗信息、状态、金额、时间，并包含编辑/查看/改价操作按钮。
- **FR-010**: 移动端 Content 区域内边距缩小至 `padding: 12px`（桌面端保持 24px）以节省屏幕空间。

### Key Entities / New Components

- **`useIsMobile` hook** (`src/hooks/useIsMobile.ts`)：通过 `window.matchMedia` 监听 768px 断点，返回 `boolean`。
- **`MobileCardList<T>` component** (`src/components/MobileCardList.tsx`)：通用移动端卡片列表，泛型，接受 `renderCard`、分页、loading/error 等 props。
- **`FilterBar`（增强）**：内部调用 `useIsMobile`，自动切换内联/Drawer 模式；Drawer 内表单字段全宽。
- **`ListPageShell`（增强）**：新增 `renderMobileCard` prop，移动端时走 `MobileCardList` 路径。
- **`DescriptionBlock`（增强）**：`column` prop 自动响应式转换。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 在 375px 宽度设备上，后台所有页面无横向溢出（`overflow-x: hidden` 场景下无内容截断），侧边栏导航可正常使用。
- **SC-002**: 日托订单列表在移动端以卡片形式展示，单个卡片内关键信息（狗名、状态、金额）在 375px 宽度下无文字截断或重叠。
- **SC-003**: 筛选 Drawer 打开/关闭动画流畅，查询/重置操作后列表数据正确更新，与桌面端筛选结果一致。
- **SC-004**: 桌面端（≥ 768px）所有现有功能与样式无回归，改动对桌面端透明。
- **SC-005**: `MobileCardList`、`useIsMobile`、`FilterBar` 的移动端 Drawer 模式、`DescriptionBlock` 响应式列数可直接复用于其他订单类页面（training-order、membership-order 等），无需重复实现移动端适配逻辑。
