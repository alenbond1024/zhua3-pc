# admin-coupon 云对象约定

**用途**: 优惠券/预约券（reservation）列表、券详情（含 entitlements、可选 entitlement_logs）、券编辑。

## getList(data)

**入参**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| startDate | string | 否 | 可选，按 created_at 或业务日期筛选 |
| endDate | string | 否 | 可选 |
| page | number | 否 | 默认 1 |
| pageSize | number | 否 | 默认 20，最大 100 |

**行为**: 查询 `reservation` 表；若传日期则按 created_at 或表内日期字段在范围内；分页。

**返回**: `{ list: Reservation[], total?: number }`.

---

## getDetail(data)

**入参**: `reservation_id`（必填）。

**行为**: 查 `reservation` 单条；查 `entitlements`（与 reservation 关联：reservation_id 或 source 关联）；可选查 `entitlement_logs`（entitlement_id in 上述 entitlements），建议 limit 条数或分页。

**返回**: `{ reservation: Reservation, entitlements: Entitlement[], entitlementLogs?: EntitlementLog[] }`；reservation 不存在则错误。

---

## editCoupon(data)

**入参**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| reservation_id | string | 是 | 要编辑的预约券 ID |
| status | string | 否 | 新状态：ACTIVE / EXPIRED / CANCELLED / USED |
| end_date | string | 否 | 新结束日期，格式 YYYY-MM-DD |
| entitlement_ops | Array | 否 | 权益操作数组，见下方说明 |

**entitlement_ops 操作类型**:

| action | 必传字段 | 可选字段 | 说明 |
|--------|---------|---------|------|
| ADD | service_type, count | display_label, remark | 新增指定类型的权益，count 为数量 |
| REMOVE | entitlement_id | reason | 删除权益（置为 CANCELLED），已使用的不可删 |
| CONSUME | entitlement_id | reason | 核销权益（置为 USED），仅 ACTIVE 可核销 |

**service_type 白名单**（ADD 操作限制）: `DAYCARE`（日托）/ `BOARDING`（夜托）/ `PICKUP`（接送）。
`DAYCARE_MEMBER` 仅由会员订单自动发放，`BEHAVIORAL_ADJUSTMENT` 为训犬专用，均不可手动新增。

**行为（事务保护）**:

1. **status 同步**：修改 reservation.status 后，同步更新关联 entitlements 的 status。
   - → CANCELLED：ACTIVE/EXPIRED 的权益同步取消
   - → EXPIRED：ACTIVE 的权益同步过期
   - → ACTIVE：EXPIRED/CANCELLED 的权益同步恢复
2. **end_date 同步**：修改 reservation.end_date 后，将所有非终态（非 CANCELLED/USED）entitlements 的 valid_to 更新为 `end_date 23:59:59.999 +08:00`。
3. **entitlement_ops**：按数组顺序逐条执行 ADD/REMOVE/CONSUME，每条操作均写入 `entitlement_logs`（action=ADJUST）。
4. **quotas 重算**：所有操作完成后，从 entitlements 实际状态重新汇总 quotas（CANCELLED 不计入 total_count，USED 计入 used_count）。
5. 更新 reservation.updated_at。

**返回**: `{ success: true, reservation_id, updated_fields: string[], quotas: Quota[] }`。

**错误码**:
- `PARAM_IS_NULL`：reservation_id 缺失
- `PARAM_INVALID`：参数格式不合法（含 service_type 白名单校验）
- `RESERVATION_NOT_FOUND`：预约券不存在
- `ENTITLEMENT_NOT_FOUND`：指定的 entitlement_id 不属于该预约券

---

## 后台 UI 交互设计：优惠券编辑

### 页面入口

优惠券列表页 → 点击某张券进入详情页 → 详情页右上角**「编辑」按钮** → 进入编辑模式（或弹出编辑抽屉/弹窗）。

### 页面布局

```
┌─────────────────────────────────────────────────────┐
│  优惠券编辑                              [保存] [取消] │
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─ 基本信息（只读）─────────────────────────────┐   │
│  │  券 ID: xxx          用户: 张三               │   │
│  │  来源订单: ORD_xxx   套餐: 日托20次卡          │   │
│  │  创建时间: 2026-01-15                         │   │
│  └───────────────────────────────────────────────┘   │
│                                                     │
│  ┌─ 可编辑字段 ──────────────────────────────────┐   │
│  │  状态:     [▼ ACTIVE     ]  ← 下拉选择        │   │
│  │  结束日期:  [📅 2026-06-30]  ← 日期选择器      │   │
│  └───────────────────────────────────────────────┘   │
│                                                     │
│  ┌─ 权益列表 ────────────────────────────────────┐   │
│  │                                               │   │
│  │  [+ 新增权益]  ← 点击弹出新增对话框            │   │
│  │                                               │   │
│  │  ┌────┬──────┬──────┬────────┬──────────────┐ │   │
│  │  │ #  │ 类型  │ 状态  │ 有效期至 │ 操作        │ │   │
│  │  ├────┼──────┼──────┼────────┼──────────────┤ │   │
│  │  │ 1  │ 日托  │ 有效  │ 06-30  │ [核销] [删除]│ │   │
│  │  │ 2  │ 日托  │ 有效  │ 06-30  │ [核销] [删除]│ │   │
│  │  │ 3  │ 日托  │ 已用  │ 06-30  │  —          │ │   │
│  │  │ 4  │ 接送  │ 有效  │ 06-30  │ [核销] [删除]│ │   │
│  │  │ 5  │ 日托  │ 已取消│ 06-30  │  —          │ │   │
│  │  └────┴──────┴──────┴────────┴──────────────┘ │   │
│  └───────────────────────────────────────────────┘   │
│                                                     │
│  ┌─ 配额汇总（自动计算，只读）───────────────────┐   │
│  │  日托: 已用 1 / 共 3     接送: 已用 0 / 共 1  │   │
│  └───────────────────────────────────────────────┘   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### 交互细节

#### 1. 状态下拉

- 选项：有效(ACTIVE) / 已过期(EXPIRED) / 已取消(CANCELLED) / 已使用(USED)
- 切换时显示提示：「修改状态将同步影响所有关联权益，是否继续？」
- 确认后标记本次编辑包含 status 变更（提交时传 status 字段）

#### 2. 结束日期

- 日期选择器，默认显示当前 end_date
- 修改时显示提示：「修改结束日期将同步更新所有有效权益的到期时间」
- 不允许选择早于今天的日期（避免误操作）

#### 3. 权益列表 - 新增

点击「+ 新增权益」按钮，弹出对话框：

```
┌─ 新增权益 ──────────────────┐
│                             │
│  权益类型:  [▼ 日托    ]    │  ← 下拉，仅 日托/夜托/接送 三选一
│  数量:      [   1      ]    │  ← 数字输入，最小 1，最大 50
│  备注:      [_________ ]    │  ← 文本输入，可选
│                             │
│         [确定]  [取消]       │
└─────────────────────────────┘
```

- 下拉选项来自接口返回的 `enums.skuServiceType`，前端过滤只展示 DAYCARE / BOARDING / PICKUP
- 确定后权益以「待新增」状态显示在列表底部（绿色高亮或带 `NEW` 标签），最终随保存一起提交

#### 4. 权益列表 - 核销 / 删除

- **核销**（CONSUME）：仅「有效」状态可操作。点击后二次确认「确认核销此权益？核销后不可恢复」
- **删除**（REMOVE）：仅「有效」/「已过期」状态可操作。点击后二次确认「确认删除此权益？」
- 已使用(USED) / 已取消(CANCELLED) 的权益不显示操作按钮，行显示为灰色

#### 5. 配额汇总

- 只读区域，实时根据权益列表的增删核销在前端计算预览
- 格式：`{display_label}: 已用 {used_count} / 共 {total_count}`
- 保存后由后端 `recalcQuotas` 计算最终值

#### 6. 保存

点击保存时，前端将本次所有变更组装为一次 `editCoupon` 调用：

```json
{
  "reservation_id": "xxx",
  "status": "ACTIVE",
  "end_date": "2026-12-31",
  "entitlement_ops": [
    { "action": "ADD", "service_type": "DAYCARE", "count": 2, "display_label": "日托" },
    { "action": "CONSUME", "entitlement_id": "ent_1", "reason": "管理员手动核销" },
    { "action": "REMOVE", "entitlement_id": "ent_2", "reason": "多发退回" }
  ]
}
```

所有变更合并为**一次请求**提交，后端在同一事务中执行，保证原子性。保存成功后刷新详情页。
