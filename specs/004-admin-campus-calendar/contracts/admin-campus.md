# Contract: admin-campus 云对象

**Consumer**: `src/services/adminApi.ts` → `campusApi`  
**Transport**: 与现有 admin 云对象一致（`post` / `list` 封装）

## getList

- **调用**: `list('admin-campus', { page?, pageSize? })`
- **响应**: `{ list: Campus[]; total: number; enums }`  
- **列表项**: 含 `status_desc`

## getDetail

- **路径**: `admin-campus/getDetail`
- **请求**: `{ campus_id: string }`（必填）
- **响应**: `{ campus: Campus; enums }`

## getCalendar

- **路径**: `admin-campus/getCalendar`
- **请求**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| campus_id | string | 否 | 默认生产园区 |
| startDate | string | 否 | YYYY-MM-DD |
| endDate | string | 否 | YYYY-MM-DD |

- **响应**: `{ list: CampusCalendar[]; total: number; campus: CampusSummary; enums }`  
  - `campus`: `{ _id, name, status, status_desc, address?, phone? }`  
  - `total` 与 `list.length` 一致；项含 `status_desc`、`type_desc`

## createCampus

- **路径**: `admin-campus/createCampus`
- **请求（必填）**: `name`, `address`, `phone`, `status`（0 / 1）  
- **可选**: `latitude`, `longitude`（字符串）
- **响应**: `{ campus: Campus; enums }`（含 `commonStatus` 等）

## updateCampus

- **路径**: `admin-campus/updateCampus`
- **请求**: `campus_id`（必填）；`name` / `address` / `phone` / `status` / `latitude` / `longitude` 至少一项
- **响应**: `{ campus: Campus }`

## upsertCalendarDay

- **路径**: `admin-campus/upsertCalendarDay`
- **请求**:

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| campus_id | string | 是 | |
| date | string | 是 | YYYY-MM-DD |
| status | string | 是 | OPEN / LIMITED / CLOSED |
| type | string | 是 | WORKDAY / HOLIDAY / SPECIAL |
| reason | string \| null | 否 | 最长 255；`null` 清空 |
| allow_types | string[] \| null | 否 | LIMITED 时；`null` 清空 |

- **响应**: `{ item: CampusCalendar }`（含 `status_desc`、`type_desc`）

## deleteCalendarDay

- **路径**: `admin-campus/deleteCalendarDay`
- **请求**（二选一）:
  - `{ _id: string }`，或
  - `{ campus_id: string, date: string }`（`date` 为 YYYY-MM-DD）
- **响应**: `{ ok: true, deleted_id: string }`
- **错误**: 如无记录 `CALENDAR_NOT_FOUND`；参数缺失 `PARAM_IS_NULL` 等

## 前端错误约定

- 与现有 `adminApi` 一致：非 2xx 或业务 `code` 错误时抛错，由 Modal/Drawer 内 `message.error` 或表单反馈展示。
