# 环境配置

[本地开发](GETTING_STARTED.md) · [部署](DEPLOYMENT.md) · [安全与隐私](SECURITY_AND_PRIVACY.md)

## 前端开关

[demoConfig.ts](../../src/app/demoConfig.ts) 仅在 `VITE_ENABLE_REMOTE_AI` 的值为 `true` 时启用远程 AI 入口。Vite 在构建时读取这个值。任何 `VITE_` 变量都可能暴露给浏览器，不能存放密钥。

- **静态演示**　将 `VITE_ENABLE_REMOTE_AI` 设为 `false`，使用模拟识别和本地计划。详见 [QR demo](../QR_DEMO_DEPLOYMENT.md)。
- **Cloudflare 构建**　用 `npm run build:cloudflare` 构建。即使启用了远程入口，用户没有配置 AI 时，图片识别与每日计划仍走本地演示路径。

## Cloudflare Worker

公开站点使用用户自带密钥模式。用户在 **AI** 里选择 Google 或 OpenAI，设置保存在当前浏览器的 `sessionStorage`。调用远程功能时，前端将设置随请求发给同源 Worker，再由 Worker 调用选定服务。请求可能产生费用。共享设备上请先点 **Clear key**，再关闭会话。

[Worker](../../worker/index.ts) 优先使用请求中的用户凭据。私有部署可以通过 Wrangler secrets 配置 `GOOGLE_AI_API_KEY` 或 `OPENAI_API_KEY`。本地 Worker 调试可用未跟踪的 `.dev.vars`。不要把运营者密钥放到公开演示站点，避免第三方消耗额度。

模型名 `GOOGLE_AI_MODEL` 和 `OPENAI_MODEL` 属于非敏感配置，见 [wrangler.jsonc](../../wrangler.jsonc)。只检查服务状态时访问 `GET /api/health`，无需提交任何真实密钥。

## 本地 Vite 开发服务器

[vite.config.ts](../../vite.config.ts) 的开发中间件读取服务端环境变量。它与生产 Worker 的用户密钥处理方式不同。联调生产接口时使用 `npm run dev:cloudflare`，仅在本机运行。请勿向仓库、构建日志、截图或问题报告中写入真实凭据和私人小票。
