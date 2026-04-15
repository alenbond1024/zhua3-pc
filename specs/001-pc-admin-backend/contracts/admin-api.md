# Admin API 契约（前端依赖）

**权威文档**: 项目根目录 [ADMIN-API-REFERENCE.md](../../../ADMIN-API-REFERENCE.md)  
**Base URL**: 由环境变量 `VITE_ADMIN_API_BASE` 配置，默认 `https://env-00jy62kupm3i.dev-hz.cloudbasefunction.cn`
**调用方式**: 所有接口 **POST**，`Content-Type: application/json`，参数在请求体 JSON 中。  
**路径**: `{Base URL}/{云对象名}/{方法名}`，例如 `.../admin-sku/getList`。

---

## 通用约定

- **成功响应**: 各接口返回业务数据结构（见下方及 API 文档）；列表统一 `{ list: T[], total: number }`。
- **错误响应**: `{ errCode: string, errMsg: string }`，前端必须据此展示可读提示，不暴露技术栈。
- **分页**: `page` 从 1 起，`pageSize` 建议不超过 100。
- **日期**: 参数格式 `YYYY-MM-DD`，闭区间。

---

## 接口一览（请求体与返回概要）

| 模块         | 方法       | 请求体概要                                      | 返回概要                          |
|--------------|------------|-------------------------------------------------|-----------------------------------|
| 日托订单     | getList    | startDate?, endDate?, page?, pageSize?          | list: Order[], total              |
| 日托订单     | getDetail  | order_id                                        | order, appointment?                |
| 训犬订单     | getList    | 同上                                            | list: Order[], total               |
| 训犬订单     | getDetail  | order_id                                        | order                             |
| 会员订单     | getList    | 同上                                            | list: Order[], total               |
| 会员订单     | getDetail  | order_id                                        | order                             |
| 会员订单     | editOrder  | order_id, pay_amount（元，仅 MEMBERSHIP）         | ok, msg, pay_amount?（分）         |
| 接送日历     | getList    | startDate?, endDate?, page?, pageSize?          | list: PickupSlotBooking[], total  |
| SKU          | getList    | campus_id?, category?, service_type?, page?, pageSize? | list: Sku[], total         |
| SKU          | getDetail  | sku_id                                          | sku, pricingRules, serviceCategoryGroup? |
| SPU          | getList    | category?, serviceType?, page?, pageSize?        | list: Spu[], total                |
| SPU          | getDetail  | spu_id                                          | spu                               |
| 金爪会员     | getList    | page?, pageSize?                                | list: (DogMembership & { dog? })[], total |
| 金爪会员     | getDetail  | dog_membership_id                                | dogMembership, dog?, plan?        |
| 园区         | getList    | page?, pageSize?                                | list: Campus[], total             |
| 园区         | getDetail  | campus_id                                       | campus                            |
| 园区         | getCalendar| campus_id?, startDate?, endDate?                | list: CampusCalendar[]            |
| 优惠券       | getList    | startDate?, endDate?, page?, pageSize?           | list: Reservation[], total       |
| 优惠券       | getDetail  | reservation_id                                  | reservation, entitlements, entitlementLogs |
| 用户         | getList    | page?, pageSize?                                | list: User[], total               |
| 用户         | getDetail  | user_id                                         | user                              |

---

## 前端实现约定

- 所有请求经统一封装发起（base URL、Content-Type、body 序列化）。
- 响应需解析 JSON；若存在 `errCode`/`errMsg` 或 HTTP 非 2xx，均视为错误，转换为前端错误态并展示可读文案。
- TypeScript 类型定义（Order、Sku、User 等）可与本契约及 API 文档对齐，放在 `src/types/` 或由代码生成维护。
