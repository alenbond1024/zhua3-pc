# Quickstart: PC 后台本地运行（002 沿用 001 环境）

**Feature**: 002-orders-calendar-view  
**仓库**: 与 001 相同单前端仓库，无新增服务或依赖。

---

## 环境与启动

与 [001-pc-admin-backend 的 quickstart](../001-pc-admin-backend/quickstart.md) 一致：

- **环境**: Node.js 18+，pnpm / npm / yarn  
- **安装**: `pnpm install`  
- **环境变量**: 可选 `VITE_ADMIN_API_BASE`  
- **启动**: `pnpm dev`  
- **构建**: `pnpm build` && `pnpm preview`

---

## 本 Feature 相关入口

- **日托订单**: 侧边栏「日托订单」→ 列表页支持切换「列表 / 日历」；详情页为 Descriptions 分组展示。  
- **接送订单**: 侧边栏「接送订单」（原接送日历）→ 默认日历模式，可切换列表；日期筛选与列表共用。  
- **金额**: 日托/训犬/会员三个列表的“实付金额”列为订单根级 `pay_amount`。

无需额外配置或安装，在 001 已就绪环境下即可开发与验证 002 改动。
