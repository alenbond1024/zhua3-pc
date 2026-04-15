# Implementation Plan: 接送与日托订单日历模式及样式优化

**Branch**: `002-orders-calendar-view` | **Date**: 2026-03-16 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/002-orders-calendar-view/spec.md`

## Summary

在现有 PC 后台（React + Vite + Ant Design + TanStack Query）上，完成：(1) 侧边栏「接送日历」改名为「接送订单」；(2) 日托订单页增加列表/日历视图切换，日历按当前月横向按天展示订单（谁/哪条狗/预约）；(3) 接送订单页同样支持列表/日历切换，且默认展示日历模式；(4) 日托订单详情用 Ant Design Descriptions 做分组与中文标签的清晰展示；(5) 日托/训犬/会员三个列表的金额列统一改为直接展示订单根级 `pay_amount`。日历采用横向日期列布局（非 iOS 月历格），与现有 Admin API（getList 按月区间、按日期分组）一致，不新增后端接口。

## Technical Context

**Language/Version**: TypeScript 5.x, React 18  
**Primary Dependencies**: Vite 5, React, React DOM, Ant Design (antd), TanStack Query, react-router-dom, dayjs（与 001 一致，见 research.md）  
**Storage**: 无本地持久化；仅调用远端 Admin API  
**Testing**: 与 001 一致；可后续补充 Vitest + React Testing Library  
**Target Platform**: 现代浏览器（PC）  
**Project Type**: 单页 Web 应用（SPA），仅前端  
**Performance Goals**: 日历模式在月度订单量约 500 内时，切换视图或变更月份后 2 秒内完成渲染（SC-002）  
**Constraints**: 接口只读、日期 YYYY-MM-DD、错误统一展示；日历数据来自现有 getList，按日期分组前端实现  
**Scale/Scope**: 2 个模块（日托订单、接送订单）增加日历视图；3 个列表金额字段修正；1 个详情页样式增强

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

项目未提供 `.specify/memory/constitution.md`，无强制门禁。设计遵循：单一前端仓库、接口契约与现有 Admin API 文档一致、不引入未在 research 中论证的新技术。Phase 1 设计完成后复检：无新增违规，通过。

## Project Structure

### Documentation (this feature)

```text
specs/002-orders-calendar-view/
├── plan.md              # 本文件
├── research.md          # Phase 0 日历 UI 与 Descriptions 结论
├── data-model.md        # Phase 1 日历视图与金额字段实体摘要
├── quickstart.md        # Phase 1 本地运行（与 001 一致）
├── contracts/           # Phase 1 本 feature 涉及的接口约定补充
└── tasks.md             # Phase 2 由 /speckit.tasks 生成
```

### Source Code (repository root)

```text
src/
├── main.tsx
├── App.tsx
├── pages/
│   ├── daycare-order/     # List 增加列表/日历切换；Detail 用 Descriptions 分组
│   ├── training-order/    # List 金额改为 record.pay_amount
│   ├── membership-order/  # List 金额改为 record.pay_amount
│   └── pickup-calendar/   # 改名为接送订单语义；默认日历；列表/日历切换
├── components/            # 新增：横向日历视图组件（按日列 + 当日订单卡片）
├── services/              # 无新接口；可选复用 adminApi 现有 getList
├── types/
└── router/
```

**Structure Decision**: 延续 001 单仓库单应用结构。日历视图以共享组件形式放在 `components/`，日托与接送页分别传入数据与配置（按日分组后的 list、日期范围、跳转详情等）。

## Complexity Tracking

（当前无 Constitution 违规，无需填写。）
