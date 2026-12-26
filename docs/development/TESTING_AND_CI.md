# 测试和 CI

[本地启动](GETTING_STARTED.md) · [测试计划](../TEST_PLAN.md) · [发布验证](DEPLOYMENT.md)

## 复现 GitHub 检查

在 Node.js 24 环境的仓库根目录运行。测试使用 Vitest 和 jsdom，测试文件与源码放在一起，公共初始化见 [src/test/setup.ts](../../src/test/setup.ts)。

```sh
npm ci --no-audit --no-fund
npm run lint
npm run typecheck
TZ=Australia/Sydney npm test -- --maxWorkers=2
npm run build
npm run build:cloudflare
```

上面的时区写法适用于 POSIX shell。用 PowerShell 时，先设置 `$env:TZ = "Australia/Sydney"`，再运行 `npm test -- --maxWorkers=2`。快速检查某个场景可单独运行 `npm test -- src/lib/storage/pantryStorage.test.ts`。

## 三条独立流程

| 流程 | 何时执行 | 核对范围 |
|---|---|---|
| [EcoPaw checks](../../.github/workflows/checks.yml) | 向 `main` 推送、向 `main` 提交拉取请求或手动运行 | 代码规范、类型、自动测试、静态和 Cloudflare 两种构建 |
| [Sync upstream](../../.github/workflows/sync-upstream.yml) | 每半小时调度或手动运行 | 将上游 `Richardafcs/pet` 的 `main` 合入此副本的 `main` |
| Cloudflare Workers Builds | 已连接的生产分支 `main` 有更新时 | 构建并部署 `pet-food-waste`，在对应提交的检查记录中查看状态 |

GitHub 检查不执行部署，也不会让 Workers Builds 自动等待测试通过。先核对拉取请求的结果，再合并。使用 GitHub 默认令牌推送的同步提交通常不会再次触发推送型 Actions，必要时手动运行 **EcoPaw checks**。

## 手动回归

浏览器交互另做人工验收。演示时使用临时浏览器资料和模拟数据。

- **库存与影响**　部分使用后数量递减，用尽后状态变为 `used`。冻结后仍能在库存中看到 `frozen pause`，当天计划移除对应任务。检查减废统计没有重复累计。
- **采购与识别**　购物清单中加入重复项，核对提醒和确认流程。用 **Mock receipt** 编辑多条候选，核对整批入库结果。
- **演示日期**　前进一天、回到真实日期、再次前进，检查连续天数和临期扣分没有重复计算。
- **存储异常**　模拟写入失败，确认出现保存提示，可以下载会话并在恢复后重试。用单独的测试资料验证，不清空日常库存。

记录设备、浏览器和复现步骤。涉及依赖变更时可另做 `npm audit --omit=dev`，这是联网检查，不包含在上述 CI 中。
