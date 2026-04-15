# Implementation Plan: PC 后台管理系统（只读列表与详情）

**Branch**: `001-pc-admin-backend` | **Date**: 2025-03-16 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-pc-admin-backend/spec.md`

## Summary

在现有 React + Vite + TypeScript 的 PC 前端工程上，实现与 Admin API 文档一致的 10 个侧边栏模块；每个模块提供列表（分页与可选筛选）与详情（除接送日历外）的只读能力，通过 POST JSON 调用既有后端接口，错误时展示友好提示。技术选型通过 Phase 0 研究确定（路由、UI 组件库、请求层），以尽量减少重复开发量。

## Technical Context

**Language/Version**: TypeScript 5.x, React 18  
**Primary Dependencies**: Vite 5, React, React DOM（现有）；路由、UI 库、HTTP 客户端见 research.md  
**Storage**: 无本地持久化；仅调用远端 Admin API，无自有后端  
**Testing**: 暂未约定；可后续补充 Vitest + React Testing Library  
**Target Platform**: 现代浏览器（PC），需支持 CORS 调用 Admin Base URL  
**Project Type**: 单页 Web 应用（SPA），仅前端  
**Performance Goals**: 列表首屏 & 详情页在常规网络下 &lt; 3s（见规格 SC-002）  
**Constraints**: 接口只读、分页 page 从 1、pageSize ≤ 100、日期 YYYY-MM-DD；错误响应统一展示  
**Scale/Scope**: 10 个业务模块、每模块列表 + 详情（或仅列表），约 10 列表页 + 9 详情页 + 1 园区日历

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

项目未提供 `.specify/memory/constitution.md`，无强制门禁。设计遵循：单一前端仓库、接口契约与现有 Admin API 文档一致、不引入未在 research 中论证的新技术。Phase 1 设计完成后复检：无新增违规，通过。

## Project Structure

### Documentation (this feature)

```text
specs/001-pc-admin-backend/
├── plan.md              # 本文件
├── research.md          # Phase 0 技术选型与结论
├── data-model.md        # Phase 1 实体与字段摘要
├── quickstart.md        # Phase 1 本地运行说明
├── contracts/           # Phase 1 与后端接口契约
└── tasks.md             # Phase 2 由 /speckit.tasks 生成
```

### Source Code (repository root)

```text
src/
├── main.tsx
├── App.tsx
├── index.css
├── pages/                # 按模块的列表/详情页
│   ├── daycare-order/
│   ├── training-order/
│   ├── membership-order/
│   ├── pickup-calendar/
│   ├── sku/
│   ├── spu/
│   ├── dog-memberships/
│   ├── campus/
│   ├── coupon/
│   └── users/
├── components/           # 通用：布局、侧边栏、表格、筛选、错误提示等
├── services/             # API 调用封装（按云对象/方法）
├── types/                # 与 contracts 一致的 TS 类型
└── router/               # 路由配置与懒加载

public/
```

**Structure Decision**: 单仓库单应用；所有接口调用指向外部 Base URL，无 backend 目录。页面按侧边栏 10 模块划分，通用组件与 API 封装复用。

## Complexity Tracking

（当前无 Constitution 违规，无需填写。）
