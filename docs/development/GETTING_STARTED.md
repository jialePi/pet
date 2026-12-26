# 本地开发

[开发手册](README.md) · [测试和 CI](TESTING_AND_CI.md) · [部署](DEPLOYMENT.md)

使用 Node.js 24 和 npm，与仓库的检查环境保持一致。在包含 [package.json](../../package.json) 和锁文件的仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开 Vite 在终端打印的本机地址。默认演示可直接用模拟识别和本地计划，不需要账号或密钥。

## 跑通一次购物检查

1. 从首页打开 **Check shopping list**，在 **Shopping list** 里分行输入 `spinach`、`2 bags rice` 和 `ice cream`，点击 **Check list**。
2. 使用示例库存时，菠菜会提示 **Skip purchase**，米会提示 **Reduce quantity**。选一项确认，再到 **Impact** 核对变化。
3. 在 **Check & Add** 里点 **Mock receipt**，编辑候选数量，确认后到库存页核对。刷新页面，确认保存结果。遇到存储警告时先下载当前会话。
4. 用 **Next day** 查看任务变化，再用 **Reset to real today** 回到当天。更改演示日期会重新计算任务和宠物状态。回到当天不会撤销已经保存的分数。

## 选择运行方式

| 目的 | 命令 | 核对内容 |
|---|---|---|
| 修改 React 界面 | `npm run dev` | 开发服务器与热更新 |
| 验证静态演示 | `npm run build` 后运行 `npm run preview` | 查看 `dist/`，不提供 Worker 接口 |
| 联调前端与 Worker | `npm run dev:cloudflare` | 在 Wrangler 打印的本机地址打开 `/api/health` |

两种构建都会写入 `dist/`，切换模式后按目标重新构建。若需演示远程 AI，先看[配置与隐私](ENVIRONMENT.md)。本机排查无需上传真实小票或调用模型。

完成修改后按[检查清单](TESTING_AND_CI.md)运行测试。
