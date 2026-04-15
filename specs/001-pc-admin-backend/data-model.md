# Data Model: PC 后台（只读视图用）

**Feature**: 001-pc-admin-backend  
**Purpose**: 前端展示与类型定义所需的实体与字段摘要，数据以后端为准，此处仅作列表/详情展示与筛选之用。

---

## 通用

- **分页响应**: 所有列表接口统一形如 `{ list: T[], total: number }`；`page` 从 1 起，`pageSize` 默认 20、最大 100。
- **错误响应**: 接口报错时 `{ errCode: string, errMsg: string }`，前端据此展示可读提示。

---

## 1. 日托订单 (admin-daycare-order)

- **实体**: Order（order_type 为 APPOINTMENT、PACKAGE）、可选 Appointment。
- **列表**: 支持 `startDate`, `endDate` (YYYY-MM-DD)、`page`, `pageSize`；按 created_at 倒序。
- **详情**: 入参 `order_id`；返回 `order` + 可选 `appointment`（存在 related_appointment_id 时带出）。

---

## 2. 训犬订单 (admin-training-order)

- **实体**: Order（order_type 为 TRAINING），含履约信息。
- **列表**: 同日期范围 + 分页。
- **详情**: 入参 `order_id`；返回 `order`。

---

## 3. 会员订单 (admin-membership-order)

- **实体**: Order（order_type 为 MEMBERSHIP）。
- **列表**: 同日期范围 + 分页。
- **详情**: 入参 `order_id`；返回 `order`。

---

## 4. 接送日历 (admin-pickup-calendar)

- **实体**: PickupSlotBooking（日期、时间段等）。
- **列表**: 仅列表，支持 `startDate`, `endDate`, `page`, `pageSize`；按 date 闭区间、date+time 排序。
- **详情**: 无。

---

## 5. SKU (admin-sku)

- **实体**: Sku；可选 SkuPricingRule[]、ServiceCategory[]（训犬类）。
- **列表**: 支持 `campus_id`, `category`, `service_type`, `page`, `pageSize`。
- **详情**: 入参 `sku_id`；返回 `sku`, `pricingRules`, 可选 `serviceCategoryGroup`。

---

## 6. SPU (admin-spu)

- **实体**: Spu（含 purchase_rule、validity、rule_type、duration 等规则）。
- **列表**: 支持 `category`, `serviceType`, `page`, `pageSize`。
- **详情**: 入参 `spu_id`；返回 `spu`。

---

## 7. 金爪会员 (admin-dog-memberships)

- **实体**: DogMembership，列表项带可选 Dog（name、breed、main_image 等）；详情可带 Dog、MembershipPlan。
- **列表**: 仅 `page`, `pageSize`。
- **详情**: 入参 `dog_membership_id`；返回 `dogMembership`, 可选 `dog`, `plan`。

---

## 8. 园区 (admin-campus)

- **实体**: Campus；另有 CampusCalendar（按园区 + 日期范围）。
- **列表**: 仅 `page`, `pageSize`。
- **详情**: 入参 `campus_id`；返回 `campus`。
- **日历**: 方法 getCalendar；入参 `campus_id?`, `startDate?`, `endDate?`；返回 `list: CampusCalendar[]`。

---

## 9. 优惠券 (admin-coupon)

- **实体**: Reservation（数据表 reservation）；详情带 Entitlement[]、EntitlementLog[]。
- **列表**: 支持 `startDate`, `endDate`, `page`, `pageSize`（日期按 created_at 范围）。
- **详情**: 入参 `reservation_id`；返回 `reservation`, `entitlements`, `entitlementLogs`。

---

## 10. 用户 (admin-users)

- **实体**: User（users 表，_id 即 user_id）。
- **列表**: 仅 `page`, `pageSize`。
- **详情**: 入参 `user_id`；返回 `user`。

---

## 前端校验/约定

- 日期筛选：格式 YYYY-MM-DD；起止顺序由前端校验或交由后端报错，前端统一展示 errMsg。
- 分页：page ≥ 1，pageSize 建议 10–100，不超过后端最大限制。
- 详情 ID：来自列表项或路由参数，缺失或无效时展示“未找到”或后端 errMsg。
