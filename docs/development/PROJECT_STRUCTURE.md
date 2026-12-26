# 项目结构

## 当前公开仓库结构

[本地开发](GETTING_STARTED.md) · [测试和 CI](TESTING_AND_CI.md) · [部署](DEPLOYMENT.md)

| 目录或文件 | 用途 |
|---|---|
| [src/](../../src/) | React 前端、领域逻辑、单元和组件测试 |
| [public/](../../public/) | 宠物素材、图标和静态响应头 |
| [worker/index.ts](../../worker/index.ts) | Cloudflare Worker 的健康检查与 AI 接口 |
| [wrangler.jsonc](../../wrangler.jsonc) | Worker 入口、资源绑定和非敏感变量 |
| [vite.config.ts](../../vite.config.ts) | 前端开发服务器和本地 API 中间件 |
| [vitest.config.ts](../../vitest.config.ts) | jsdom 环境与测试初始化 |
| [.github/workflows/](../../.github/workflows/) | 质量检查与上游同步 |
| [docs/](../README.md) | 产品设计、开发手册和验证清单 |

## 源码目录

```text
src/
├── app/
│   ├── App.tsx
│   ├── demoConfig.ts
│   └── types.ts
├── components/
│   ├── layout/
│   ├── pet/
│   └── ui/
├── data/
│   └── demoData.ts
├── features/
│   ├── add-items/
│   ├── dashboard/
│   ├── impact/
│   ├── inventory/
│   └── settings/
├── lib/
│   ├── ai/
│   ├── dates/
│   ├── impact/
│   ├── pet-state/
│   ├── planning/
│   ├── purchase-guard/
│   ├── recognition/
│   └── storage/
├── test/
└── types/
    └── domain.ts
```

## 模块边界

### `features/*`

面向用户流程的 UI 模块，包含页面片段、表单、列表和交互状态。

复杂业务规则不应直接写在 UI 中。规划、宠物状态、识别归一化、购买防护和库存动作应放入 `lib/`。

### `lib/planning`

[generatePlan](../../src/lib/planning/planning.ts) 根据库存、行动历史和演示日期生成计划。仅考虑 `active` 食物，跳过当天已完成的任务。返回对象中的 `today`、`week`、`review` 都是 `PlanItem[]`。算法不依赖 React，也不读写浏览器存储。

### `lib/ai`

AI 每日计划根据当前可用食物和当天任务提出建议。库存仍以本机保存的记录为准。客户端会重新核对返回结果，移除引用已用完或已冻结食物的任务。

### `lib/pet-state`

根据当前宠物状态、行动历史、库存风险和日期计算新状态。`frozen` 食物不应让宠物进入 `hungry`。

### `lib/recognition`

提供小票和食物照片的模拟候选，校验识别结果并统一数量与单位。例如两盒各 500 克的商品按件数记录，并在备注里保留单件规格。

### `lib/storage`

使用 Zustand 管理演示初始数据和本地保存。`applyInventoryAction` 处理部分使用、用完、冻结、分享和丢弃。存储失败时保留本次会话，处理方式见[状态与存储](STATE_AND_STORAGE.md)。

### `types/domain.ts`

集中定义跨模块共享类型，变更时同步更新[数据模型](../DATA_MODEL.md)。

## 模块依赖

- 界面通过应用逻辑发起识别，供应商调用留在服务端。
- 宠物组件和 AI 建议不能直接修改库存或行动记录。
- 统一维护食品安全提示，避免多个组件各自作出判断。

## 文件命名

React 组件用 `PascalCase.tsx`，工具函数用 `camelCase.ts`，测试用 `*.test.ts` 或 `*.test.tsx`。

## 公开仓库维护规则

功能变更应同步维护相关文档、验证命令和测试。临时构建、个人库存、密钥和本地测试报告请留在仓库之外。
