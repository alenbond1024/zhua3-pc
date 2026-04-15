# Data Model: Admin Mobile Parity (Audit & UI)

本功能**不引入新的远端业务实体或 API 字段**；以下为**审计与验收用的逻辑模型**，用于跟踪各后台模块的移动适配状态。

## 审计项（AuditItem）

| 字段 | 说明 |
|------|------|
| `moduleId` | 模块标识，与路由段一致（如 `daycare-order`、`admins`）。 |
| `surfaceType` | `list` \| `detail` \| `other`（如仅列表页内的 Modal/Drawer 流程可记在对应 list 的备注中）。 |
| `routePattern` | 路由模式，如 `/daycare-order`、`/daycare-order/:id`。 |
| `primaryFiles` | 主要实现文件路径（便于复查）。 |
| `mobileStatus` | `pass` \| `gap` \| `exception`（需备注与批准人/日期）。 |
| `notes` | 例外原因、后续跟进或依赖组件改造说明。 |

## 模块清单（初始枚举，实施时与路由同步）

| moduleId | list | detail | 备注 |
|----------|------|--------|------|
| daycare-order | ✓ | ✓ | 参照 |
| training-order | ✓ | ✓ | |
| membership-order | ✓ | ✓ | |
| pickup-calendar | ✓ | — | 单页列表 + 弹窗/抽屉 |
| sku | ✓ | ✓ | |
| spu | ✓ | ✓ | |
| dog-memberships | ✓ | ✓ | |
| campus | ✓ | ✓ | `calendar` 路由为重定向 |
| coupon | ✓ | ✓ | |
| admins | ✓ | — | 非 `ListPageShell`，需单独审计 |
| users | ✓ | ✓ | |

## 校验规则

- 每个 `list` / `detail` 至少有一条 `AuditItem`，`mobileStatus=pass` 或带记录的 `exception` 才视为满足规格 SC-001 / SC-002。
- 日期类控件月份语言：在 `mobileStatus=pass` 的模块中，抽检 `DatePicker` / `RangePicker` / `ResponsiveDateRangePicker` 面板头部为中文月份。

## 状态迁移

不适用业务状态机；审计状态仅在 `gap` → `pass`（修复）或 `gap` → `exception`（批准例外）间变更。
