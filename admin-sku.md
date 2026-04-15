# admin-sku 云对象约定

**用途**: SKU 列表（按类别）、SKU 详情（**定价规则 `pricingRules` 合并在详情中**，不单独提供列表接口）、训犬类可按 `service_category` 分组；**更新**时在同一事务内写 `sku` 与 `sku_pricing_rule`。

**说明（阶梯 / 按时段）**: 库内可存在 `pricing_type` 为 `TIER`、`TIME` 的规则，但 **C 端计费未接入**，后台接口 **不下发** 这两类规则，**`enums.skuPricingType` 仅含 FLAT、WEIGHT、DISTANCE**。`updateSku` **拒绝** 对 TIER/TIME 规则的修改。

---

## getList(data)

**入参**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| campus_id | string | 否 | 仅当传入时按园区筛选；不传返回全部 |
| category / service_type | string | 否 | 按服务类型精确筛选 |
| name | string | 否 | SKU 名称模糊 |
| page | number | 否 | 默认 1 |
| pageSize | number | 否 | 默认 20，最大 100 |

**行为**: 查询 `sku` 表，分页；列表项带 `service_type_desc`、`pricing_type_desc`、`status_desc`。

**返回**: `{ list: Sku[], total: number, enums }`。`enums` 见文末「后台 SKU 枚举」。

---

## getDetail(data)

**入参**: `sku_id`（必填）。

**行为**:

1. 查 `sku` 单条；
2. 查 `sku_pricing_rule`（`where: { sku_id }`），**过滤掉** `pricing_type` 为 `TIER`、`TIME` 的记录后作为 `pricingRules`；
3. 若 `sku.service_type === 'BEHAVIORAL_ADJUSTMENT'`，按 `sort` 升序查全量 `service_category`：
   - `serviceCategoryGroup`：该 SKU 当前所属的分类（从 `skus` 数组中匹配），无则字段省略；
   - `enums.serviceCategory`：所有分类的选项 `[{ value: _id, label: name, code }]`，供前端下拉。

**返回**: `{ sku, pricingRules, serviceCategoryGroup?, enums }`；SKU 不存在则 `SKU_NOT_FOUND`。

---

## updateSku(data)

**入参**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| sku_id | string | 是 | 目标 SKU |
| sku | object | 否 | 可编辑子集，见下表 |
| pricing_rule_updates | array | 否 | 每项见下表；`rule_id` 不可重复 |
| service_category_id | string | 否 | **仅训犬类 SKU** 可传；将该 SKU 移动到指定分类（从所有当前分类中移除，加入目标分类）；`enums.serviceCategory` 提供可选值 |

`sku`、`pricing_rule_updates`、`service_category_id` **三者至少其一非空**。

**sku 允许字段**（其余字段传入则 `PARAM_INVALID`）:

| 字段 | 类型 | 说明 |
|------|------|------|
| name | string | 去空格后非空 |
| status | number | 仅 `0` / `1` |
| tags | string[] | 会转为字符串 |
| remark | string | 可空串 |

**pricing_rule_updates[] 每项**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| rule_id | string | 是 | `sku_pricing_rule._id` |
| rules | array | 是 | 与现网该条记录的 `rules` **条数必须一致**；仅合并金额类字段（见下） |

**禁止** 在每项中出现字段：`pricing_type`、`day_type`、`sku_id`、`status`（防止改类型或归属）。

**rules 合并规则**（单位：**分**，整数）:

- **FLAT / WEIGHT**: 按索引与现网 `rules` 对齐；仅当传入项含 `price` 时更新该档 `price`；`min`/`max` 等以库内为准。
- **DISTANCE**: 可更新 `free_km`（非负小数）、`price_per_km`（非负整数分）、`price`（若有）；未传的字段保持库内原值。

**service_category 移动逻辑**（仅 `BEHAVIORAL_ADJUSTMENT` SKU）：

- 校验 `service_category_id` 存在，否则 `CATEGORY_NOT_FOUND`；
- 事务内：把 `sku_id` 从所有非目标分类的 `skus` 数组中过滤掉，再 push 到目标分类；若已在目标分类则跳过 push；
- 若同时更改 `sku.name`，目标分类及当前分类的 `skus[].name` 也会同步更新（原子操作）；
- 若 SKU 非训犬类却传了 `service_category_id`，返回 `PARAM_INVALID`。

**事务**: 在同一数据库事务内顺序执行：校验 SKU 存在 → 更新 `sku`（若有）→ 逐条校验并更新 `sku_pricing_rule`（若有）→ 处理 `service_category` 变更（若有）→ `commit`；任一步失败 `rollback` 并返回错误。

**错误码（节选）**:

| errCode | 说明 |
|---------|------|
| PARAM_IS_NULL | 缺 `sku_id` |
| PARAM_INVALID | 字段非法、rules 条数不一致、非训犬类传 `service_category_id` 等 |
| SKU_NOT_FOUND | SKU 不存在 |
| PRICING_RULE_NOT_FOUND | `rule_id` 不存在 |
| PRICING_RULE_MISMATCH | 规则不属于该 `sku_id` |
| PRICING_TYPE_NOT_EDITABLE | TIER/TIME 或未支持类型 |
| RULE_INVALID | 现网 `rules` 为空无法改价 |
| CATEGORY_NOT_FOUND | `service_category_id` 对应分类不存在 |

**返回**: `{ ok: true, msg: '更新成功', sku, pricingRules, serviceCategoryGroup?, enums }`（与 `getDetail` 结构一致，便于前端直接替换详情态）。

---

## 后台 SKU 枚举（`getList` / `getDetail` / `updateSku` 的 `enums`）

- `skuServiceType`、`skuStatus`、`dayType`：全量选项。
- **`skuPricingType`**：仅 **`FLAT`、`WEIGHT`、`DISTANCE`**（不含 `TIER`、`TIME`）。

列表/详情中 SKU 文档若仍为 `TIER`/`TIME`，`pricing_type_desc` 仍可能来自全量字典（与 `enums` 选项集可能不一致），以 **不下发对应 `pricingRules`** 与 **禁止 `updateSku` 改该类型规则** 为准。
