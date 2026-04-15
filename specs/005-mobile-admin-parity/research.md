# Research: Admin Mobile Parity & Chinese Calendar Months

## 1. 参照实现（日托订单）

**Decision**: 以 `src/pages/daycare-order/List.tsx` 与 `Detail.tsx` 为移动端行为与布局的**规范参照**；`FilterBar`、`ListPageShell` + `renderMobileCard`、`DescriptionBlock` 响应式列、`useIsMobile` 调整 `Drawer`/`Modal` 宽度、`ResponsiveDateRangePicker` 作为日期区间标准。

**Rationale**: 规格明确要求「以日托订单为准」；仓库 constitution 已将 768px 断点与上述组件模式定为全站范式。

**Alternatives considered**: 逐页自定义断点或组件 — 与 constitution 冲突，拒绝。

---

## 2. dayjs 全局中文与日历面板月份

**Decision**: 在应用入口（`main.tsx` 或 `App.tsx`）为 **dayjs** 设置中文 locale：`import 'dayjs/locale/zh-cn'` 并执行 `dayjs.locale('zh-cn')`，保证所有依赖 dayjs 的 Ant Design `DatePicker` / `RangePicker` 面板月份、星期等按中文区域展示。保留现有 `ConfigProvider locale={zhCN}`（antd 文案与组件级 locale）。

**Rationale**: 项目已配置 `antd/locale/zh_CN`，但未导入 dayjs 的 `zh-cn` locale；Ant Design 6 日期类组件使用 dayjs，**默认 dayjs 为英文**，会导致日历头部月份显示为英文。全局限定一次即可覆盖筛选区、表单、抽屉内所有 DatePicker。

**Alternatives considered**:

- 仅对单个 DatePicker 传 `locale` — 维护成本高，易遗漏。
- 使用 `moment` — 项目已锁定 dayjs，不适用。

---

## 3. `ListPageShell` 内嵌 `RangePicker`

**Decision**: `ListPageShell` 在 `dateRange` + `onDateChange` 时使用桌面 `DatePicker.RangePicker`（见 `ListPageShell.tsx`）。凡使用该能力的列表页在移动端应改为与 constitution 一致：**使用能渲染为 `ResponsiveDateRangePicker` 的筛选方案**，或扩展 `ListPageShell` 在 `isMobile` 时使用 `ResponsiveDateRangePicker`（需一次组件级改造，避免多页重复）。

**Rationale**: 双月 `RangePicker` 在窄屏易横向溢出；规格要求与 daycare 一致。

**Alternatives considered**: 各页复制筛选区 — 违反组件化优先；优先抽组件或改 `ListPageShell`。

---

## 4. 未使用 `ListPageShell` 的列表（如管理员账号）

**Decision**: `admins/List.tsx` 等自定义 `Table` + `FilterBar` 的页面，按同一套 constitution 检查：**移动端 `FilterBar` 底部抽屉、`Table` 在移动端需卡片化或等价可操作策略**（可抽共用模式或局部 `useIsMobile` + 简化列/卡片列表）。

**Rationale**: 规格要求「所有列表」；不能因未用 `ListPageShell` 而跳过。

---

## 5. 审计清单范围（与路由对齐）

**Decision**: 审计范围与 `src/router/index.tsx` 中受 `AuthGuard` 的业务路由一致，包含：`daycare-order`、`training-order`、`membership-order`、`pickup-calendar`、`sku`、`spu`、`dog-memberships`、`campus`（含列表/详情；`calendar` 为重定向）、`coupon`、`admins`、`users`；排除纯 `login`、`no-permission`（非业务列表/详情主流程）。

**Rationale**: 与规格「后台所有列表和详情」及 FR-005 一致；`campus/calendar` 已合并至园区列表，单独一行标注「重定向」即可。

---

## 6. 测试与质量门禁

**Decision**: 手工与浏览器设备模拟为主：375px 宽度无主要区域横向溢出；`npx tsc --noEmit` 零错误；与 constitution「移动端（375px）无横向溢出」一致。

**Rationale**: 仓库脚本以 `tsc` + `lint` 为主，无 E2E；规格成功标准以清单 + 抽检为主。

---

## 已解决的 NEEDS CLARIFICATION

本功能技术上下文在仓库内均有据可依（constitution、参照页、路由），**无**未解决的 `NEEDS CLARIFICATION` 项。
