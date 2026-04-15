# Research: 园区管理与日历维护

**Feature**: 004-admin-campus-calendar | **Date**: 2026-03-21

## 1. 列表与日历：同页 Segmented 还是独立 `/campus/calendar` 路由？

**Decision**: 以 **`src/pages/campus/List.tsx` 内 Segmented「列表 | 日历」** 为主实现，与 `pickup-calendar/List.tsx` 一致；`/campus/calendar` 路由保留时可改为 **redirect 到 `/campus?view=calendar`** 或继续渲染同一容器组件，避免两套筛选状态。

**Rationale**: 规格要求列表与日历模式切换且交互对齐接送日历；同页可减少跳转并共享 `campus_id`、月份区间状态。当前 `Calendar.tsx` 为简易 Table，升级后不宜长期维护两份逻辑。

**Alternatives considered**: 仅保留独立路由日历页 — 与「列表/日历切换」规格一致但操作路径更长，且需重复园区选择器。

---

## 2. 空日期格点击新增：如何复用 `HorizontalCalendar`？

**Decision**: 为 `HorizontalCalendar` 增加可选 prop **`onEmptyCellClick?: (date: string) => void`**。当某日 `items.length === 0` 且该回调存在时，将空状态区域渲染为可点击（按钮样式或整块 `role="button"`），打开 `CampusCalendarDayModal`，`date` 预填，`initialRecord` 为空。

**Rationale**: 符合 constitution「跨页面复用的交互封装进 components」；接送日历无需该能力时不传回调，行为不变。

**Alternatives considered**: 仅在园区页复制一份日历网格 — 重复维护成本高，违反组件化原则。

---

## 3. 日历默认园区与 `getCalendar` 未传 `campus_id`？

**Decision**: UI **明确展示**当前 `campus_id`（Select 选项来自 `getList`）；初始值优先 **列表第一条** 或 **sessionStorage 恢复**；若用户清空选择则依赖后端默认生产园区（与云对象约定一致），界面显示提示文案：「未选园区时使用默认园区」。

**Rationale**: 规格 FR-009 要求界面可知当前所涉园区；后端已有默认行为，前端不必伪造 ID。

**Alternatives considered**: 强制必选园区 — 更清晰但可能阻断仅用默认园区的运维路径；若产品后续要求再收紧。

---

## 4. `allow_types` 与 LIMITED 的 UX

**Decision**: 当 `status === 'LIMITED'` 时展示多选或标签输入（选项来自 `enums` 若后端返回；若无则与后端约定静态业务类型枚举）。`status !== 'LIMITED'` 时隐藏或禁用 `allow_types`，提交前清空或传 `null` 由表单逻辑统一处理。

**Rationale**: 与 `upsertCalendarDay` 契约一致，避免无效组合。

**Alternatives considered**: 始终展示 allow_types — 增加噪音且易误填。

---

## 5. 新建园区 `createCampus`

**Decision**: 若列表页保留「新建」按钮，使用独立 Drawer（可与 `EditCampusDrawer` 共用表单，mode=create|edit）。若当前产品无新建入口，可仅实现编辑；规格 FR-010 为条件句，以菜单/产品为准。

**Rationale**: constitution 要求写操作独立组件；与优惠券等模块模式一致。
