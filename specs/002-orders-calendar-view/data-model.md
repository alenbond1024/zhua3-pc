# Data Model: 002 日历视图与列表/详情展示

**Feature**: 002-orders-calendar-view  
**Purpose**: 本 feature 涉及的实体与字段摘要，用于前端日历分组、列表金额列与详情 Descriptions。数据以后端为准。

---

## 1. 日托订单（admin-daycare-order）— 列表与日历

- **列表/日历共用**: getList 返回 `list: Order[]`，每项含 `_id`、`created_at`、`order_type_desc`、`status_desc`、`payment_status_desc`、**`pay_amount`**（根级，单位：分）、以及后端若提供的用户/狗狗/预约相关展示字段。
- **日历分组**: 前端以 `created_at` 的日期部分（YYYY-MM-DD）为键，将 list 分组为 `Map<string, Order[]>`；当月日期序列由 startDate/endDate（当月首尾）生成，空日展示空列。
- **金额展示**: 列表“实付金额”列使用 `record.pay_amount`，经 PayAmountCell 转为元显示。

---

## 2. 接送订单（admin-pickup-calendar）— 列表与日历

- **列表/日历共用**: getList 返回 `list: PickupSlotBooking[]`，每项含 `_id`、**`date`**（YYYY-MM-DD）、`time`/`slot_time`、类型（接/送）、园区、用户/狗狗等（以接口实际返回为准）。
- **日历分组**: 以 `date` 为键将 list 分组为 `Map<string, PickupSlotBooking[]>`；日期序列由请求的 startDate/endDate 生成。
- **默认视图**: 接送订单页首次进入为日历模式（默认 viewMode=calendar），筛选条件（日期范围）与列表模式共用。

---

## 3. 日托订单详情 — Descriptions 展示

- **数据**: getDetail 返回 `order`、可选 `appointment`；order 根级含 `pay_amount` 及状态、时间等。
- **展示结构**: 
  - 订单基本信息：订单号、订单类型、订单状态、支付状态、实付金额（pay_amount）、创建时间等，items 显式定义、中文 label。
  - 关联预约（若有）：appointment 关键字段，显式 items + 中文 label。
  - 其他（用户/狗狗）若接口带出，可再设一块 Descriptions。

---

## 4. 训犬订单、会员订单 — 列表金额

- **列表**: getList 返回 Order[]，每项根级含 **`pay_amount`**。列表“实付金额”列改为 `record.pay_amount`，经 PayAmountCell 展示；不再使用 `record.price_snapshot?.pay_amount`。

---

## 5. 前端视图状态（不持久化）

- **viewMode**: 'list' | 'calendar'，日托订单与接送订单页各自维护；接送订单默认 'calendar'。
- **筛选条件**: 与 001 一致（日期范围、订单状态等），列表与日历共用同一 applied 状态，保证 FR-005 筛选与视图联动。

---

## 前端校验/约定

- 日期范围：日历模式请求 getList 时 startDate/endDate 为当月首尾（或用户选择的区间），格式 YYYY-MM-DD。
- 金额：后端为分时，PayAmountCell 除以 100 显示元；若后端已为元则按需调整。
- 空日：日历中某日无订单时显示“暂无订单”或占位，不省略该列。
