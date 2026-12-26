# 部署 EcoPaw

[生产站点](https://pet-food-waste.jialepi-apps.workers.dev/) · [健康检查](https://pet-food-waste.jialepi-apps.workers.dev/api/health) · [静态二维码演示](../QR_DEMO_DEPLOYMENT.md)

## Cloudflare Workers

此副本的 `main` 已连接 Workers Builds。前端与 API 由同一 Worker `pet-food-waste` 提供。[wrangler.jsonc](../../wrangler.jsonc) 指向 `dist/` 和 [worker/index.ts](../../worker/index.ts)，`/api/*` 优先交给 Worker。静态安全响应头来自 [public/_headers](../../public/_headers)。

1. 在拉取请求上核对 [EcoPaw checks](TESTING_AND_CI.md) 和必要的手工回归，再合入 `main`。GitHub CI 和 Cloudflare 构建各自运行。
2. 在合并后提交的检查记录中找到 **Workers Builds: pet-food-waste**，核对提交号、构建结果和 Worker 版本。只有上游同步成功或 CI 通过时，还需另查部署状态。
3. 打开生产地址，按下方清单验收。自动部署完成后无需再执行手动发布。

### 本地预检

安装依赖后，可以只构建并模拟打包。以下命令不会发布到生产。

```sh
npm run build:cloudflare
npx wrangler deploy --dry-run
```

需要检查本机 API 时，运行 `npm run dev:cloudflare`。生产 Worker 接收 `POST /api/recognize`、`POST /api/coach` 和 `POST /api/daily-plan`。例行验收只需健康检查与本地模拟功能。

### 手动发布与回滚

仅在需要手动发布时使用 `npm run deploy`。它会重新构建并运行 `wrangler deploy`。先核对当前 Git 提交和 Cloudflare 账户，确认目标是自己的 Worker。配置只指定服务名。新副本部署前请改成自己的服务名并配置对应账户。

部署前记下当前生产版本和 Git 提交。若新版本异常，在 Cloudflare 的部署记录中选择先前已验收的版本回滚，再修正 `main` 上的问题。回滚后重新核对首页、资源和健康检查。浏览器本地库存不会随服务器回滚。

## 发布检查清单

- [ ] 首页可在手机与桌面打开，脚本与样式文件来自本次构建。
- [ ] `GET /api/health` 返回 HTTP 200。公开站点预期 `ok` 为 `true`、`mode` 为 `bring-your-own-key`、`operatorAiConfigured` 为 `false`。
- [ ] 使用空白浏览器资料，购物清单可检查重复项，模拟小票允许编辑后再确认入库。
- [ ] 冻结或使用食物后，计划与库存同步。刷新后，正常保存的库存仍在。
- [ ] 前端包中没有服务端密钥。检查[远程 AI 配置](ENVIRONMENT.md)时，避免上传私人照片或小票。

## 独立静态演示

只需前端时，按 [QR Demo Deployment](../QR_DEMO_DEPLOYMENT.md) 构建并托管 `dist/`。静态版本使用模拟识别和本地规则，无需 Worker。更换域名后，浏览器不会自动迁移旧站点的库存。
