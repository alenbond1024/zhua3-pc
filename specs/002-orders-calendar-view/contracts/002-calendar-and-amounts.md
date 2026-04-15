# 002 日历视图与金额字段 — 接口使用约定

**依赖**: 项目根 [ADMIN-API-REFERENCE.md](../../../ADMIN-API-REFERENCE.md) 与 [001 contracts/admin-api.md](../001-pc-admin-backend/contracts/admin-api.md)。  
本文件仅约定本 feature 内对现有接口的使用方式与前端展示规则。

---

## 1. 日历视图数据来源

- **日托订单日历**: 使用 `admin-daycare-order/getList`，请求体传 `startDate`、`endDate`（当月首日～末日的 YYYY-MM-DD）、`page`、`pageSize`（可按需放大以拉全月），可选 `status`、`payment_status`。前端对返回的 `list` 按 `created_at` 的日期部分分组，按日展示。
- **接送订单日历**: 使用 `admin-pickup-calendar/getList`，请求体传 `startDate`、`endDate`、`page`、`pageSize`。前端对返回的 `list` 按 `date` 字段分组，按日展示。

不新增接口；日历与列表共用同一 getList，仅展示形态不同。

---

## 2. 列表“实付金额”列

- **日托订单、训犬订单、会员订单** 三个列表页中，“实付金额”列**必须**使用订单根级字段 **`pay_amount`**（即 `record.pay_amount`），不得使用 `record.price_snapshot?.pay_amount` 或其他来源。
- 若后端 `pay_amount` 单位为分，前端沿用现有 `PayAmountCell` 逻辑（除以 100 显示元）；若单位为元则直接展示。

---

## 3. 日托订单详情

- 使用 `admin-daycare-order/getDetail`，入参 `order_id`。返回 `order`、可选 `appointment`。
- 前端使用 Ant Design Descriptions，分块展示（订单基本信息、关联预约等），items 显式定义、中文 label；金额与时间需格式化展示（与列表一致）。

---

## 4. 侧边栏与路由

- 侧边栏原「接送日历」文案改为「接送订单」；路由 path 仍为 `/pickup-calendar`，仅展示名称变更。
- 日托订单、接送订单的列表/日历切换为前端状态，不改变 URL 或接口契约。
