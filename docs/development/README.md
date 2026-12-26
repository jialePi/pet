# EcoPaw 开发手册

[文档首页](../README.md) · [本地启动](GETTING_STARTED.md) · [测试和 CI](TESTING_AND_CI.md) · [部署与回滚](DEPLOYMENT.md)

前端使用 Vite、React 和 TypeScript。Zustand 管理库存与宠物状态，浏览器通过 localStorage 保存数据。Cloudflare Worker 提供可选的远程识别和计划接口。

## 按改动查阅

| 改动 | 相关文档 |
|---|---|
| 页面和组件 | [项目结构](PROJECT_STRUCTURE.md) · [编码规范](CODING_STANDARDS.md) · [交互流程](../UX_FLOWS.md) |
| 库存、计分和计划 | [模块契约](MODULE_CONTRACTS.md) · [状态与存储](STATE_AND_STORAGE.md) · [计划算法](../PLANNING_ALGORITHM.md) |
| 图片识别与后端 | [环境配置](ENVIRONMENT.md) · [API 设计预案](API_DESIGN.md) · [安全与隐私](SECURITY_AND_PRIVACY.md) |
| 排查问题 | [观察与日志](OBSERVABILITY.md) · [缺陷分级](DEFECT_POLICY.md) · [测试计划](../TEST_PLAN.md) |

## 协作与复核

- **准备任务**　[任务拆分](TASK_BREAKDOWN.md) · [需求追踪](REQUIREMENTS_TRACEABILITY.md) · [开发前检查](DEFINITION_OF_READY.md)
- **交付检查**　[完成标准](DEFINITION_OF_DONE.md) · [质量要求](QUALITY_GATES.md) · [二维码演示](../QR_DEMO_DEPLOYMENT.md)
- **记录决策**　[技术决策模板](ADR_TEMPLATE.md) · [工程复核记录](ENGINEERING_REVIEW.md)

计划算法和宠物状态计算应保持可独立测试。识别结果允许编辑、拒绝和追溯来源。上传小票或照片前，向用户说明数据去向。食品安全相关提示应避免给出确定性判断。
