# Research: 日历视图与详情样式（Phase 0）

**Feature**: 002-orders-calendar-view  
**Purpose**: 确定横向日历布局实现方式与日托详情 Descriptions 分组方式，不引入新依赖。

---

## 1. 横向“按天排列”日历布局

- **Decision**: 使用 **CSS Flexbox 或 Grid** 在页面内横向排列“日期列”，每列为一自然日；每列内用卡片或列表展示该日订单（用户/狗狗/预约摘要）。数据层：对 getList 返回的 list 按“日期键”（日托按 `created_at` 的日期部分，接送按 `date` 字段）做前端分组，得到 `Map<YYYY-MM-DD, Item[]>` 再按 `dates` 顺序渲染。
- **Rationale**: 规格明确要求“横向每天排列”“不是 iOS 那种月历格”，且接口已是 getList 按 startDate/endDate 拉取整月，无需新接口；前端分组与现有 React 状态/React Query 兼容，dayjs 已存在可做日期解析与格式化为“M月D日”。
- **Alternatives considered**: 使用第三方日历组件（如 fullcalendar）— 多为月历格或周视图，与“横向按天列”不符，且引入新依赖；服务端按日聚合— 需改后端，规格约定只读与现有 API。

---

## 2. 日历视图中“谁 / 哪条狗 / 预约”展示

- **Decision**: 每条订单在日历格内展示为一行或一张小卡片，文案取自当前 getList 返回字段：优先使用接口已有的用户昵称、狗狗名称、预约相关描述字段（如 `user_nickname`、`dog_name`、`appointment_id` 或后端提供的 xxx_desc）；若接口未返回则展示订单 ID 或“—”占位，后续可随 API 扩展补充。
- **Rationale**: 不改变后端契约；与 ADMIN-API-REFERENCE 中 list 项含 xxx_desc 等约定一致，前端仅做展示与分组。
- **Alternatives considered**: 为每条日历项请求 getDetail — 请求量过大，不采纳；要求后端新增“按日聚合”接口 — 超出本 feature 只读与现有接口范围。

---

## 3. 日托订单详情 Descriptions 分组与标签

- **Decision**: 使用 **Ant Design Descriptions** 多块展示：一块“订单基本信息”（订单号、状态、支付状态、实付金额、创建时间等，字段配中文 label）；一块“关联预约”（若有 appointment，关键字段中文 label）；可选一块“用户/狗狗”若接口带出。不用 `objectToItems` 全量展平，改为**显式定义 items 数组**，key 与 API 字段对应，label 为中文，对金额、时间等做格式化（沿用 PayAmountCell 逻辑与 dayjs 格式化）。
- **Rationale**: 规格要求“描述列表/字段分组”“清晰易核对”；antd 已接入，Descriptions 支持 title、column、items，满足分组与可读性。
- **Alternatives considered**: 继续 objectToItems 全量展示 — 键名为英文、无分组，不符合“清晰易读”；新增 PDF 导出 — 超出当前 scope。

---

## 4. 列表金额字段数据来源

- **Decision**: 日托/训犬/会员三个列表的“实付金额”列**统一改为使用订单根级字段 `record.pay_amount`**，不再使用 `record.price_snapshot?.pay_amount`。展示逻辑仍用现有 `PayAmountCell`（后端为分则除以 100 显示元）。
- **Rationale**: 规格明确“直接展示 pay_amount”；与 ADMIN-API-REFERENCE 中订单结构一致，避免与后端实际字段不一致导致的错误展示。
- **Alternatives considered**: 保留 price_snapshot — 与规格“直接展示 pay_amount”不符。

---

## 总结

| 领域           | 选型                     | 说明                                   |
|----------------|--------------------------|----------------------------------------|
| 日历布局       | Flex/Grid + 前端按日分组 | 横向日期列，每列当日订单卡片/列表      |
| 日历数据       | 现有 getList 按月区间    | 日托按 created_at 日分组，接送按 date  |
| 详情展示       | antd Descriptions 显式 items | 分组 + 中文 label + 金额/时间格式化 |
| 列表金额       | record.pay_amount        | 三处列表统一，复用 PayAmountCell      |

以上选型均无需 NEEDS CLARIFICATION，可直接进入 Phase 1 设计与实现。
