# Data Model: 园区管理与日历维护

**Feature**: 004-admin-campus-calendar

## Campus（园区）

| 字段 | 说明 | 规则 |
|------|------|------|
| `_id` | 园区 ID | 只读；编辑、日历查询作为 `campus_id` |
| `name` | 名称 | 必填；创建/更新非空字符串 |
| `address` | 地址 | 必填 |
| `phone` | 电话 | 必填 |
| `status` | 启用状态 | `0` 禁用 / `1` 启用 |
| `status_desc` | 状态文案 | 展示用，后端返回 |
| `latitude`, `longitude` | 坐标 | 可选字符串，与表一致 |
| `created_at`, `update_time` | 时间 | 只读展示（若有） |

**关系**: 1 个 Campus 对应多条 `campus_calendar`（按日唯一）。

**状态**: 无复杂状态机；`status` 二元或枚举由后端定义。

---

## CampusCalendar（园区日历日）

对应表 `campus_calendar`；业务上「某园区某日」唯一。

| 字段 | 说明 | 规则 |
|------|------|------|
| `_id` | 文档 ID | 只读 |
| `campus_id` | 园区 | 必填；与查询上下文一致 |
| `date` | 自然日 | `YYYY-MM-DD`；Modal 在编辑已存在记录时只读 |
| `status` | 当日营业状态 | `OPEN` / `LIMITED` / `CLOSED` |
| `type` | 日期类型 | `WORKDAY` / `HOLIDAY` / `SPECIAL` |
| `reason` | 说明 | 可选；最长 255；清空传 `null` |
| `allow_types` | 受限日允许的业务类型 | 仅 `LIMITED` 有意义；`string[]` 或 `null` 清空 |
| `status_desc`, `type_desc` | 展示文案 | 只读 |

**校验（前端）**:

- `reason` 长度 ≤ 255。
- `status === 'LIMITED'` 时建议校验 `allow_types` 非空（若产品要求；否则与后端错误提示对齐）。
- 提交前对枚举使用 Select，避免自由文本。

**查询区间**: `getCalendar` 使用闭区间 `[startDate, endDate]`，日历视图传当月首尾日。

---

## API 响应中的辅助对象

- **`enums`**: 列表/详情/日历接口可能返回 `commonStatus`、`calendarStatus`、`calendarType`、`allowType` 等（具体键名以实际响应为准，前端做可选降级）。
- **日历响应 `campus` 摘要**: 用于展示当前园区名称、`status` / `status_desc`；`status === 0` 时日历工具栏展示 Alert 并禁用或二次确认写操作。
