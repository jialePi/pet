# EcoPaw 文档

[体验 EcoPaw](https://pet-food-waste.jialepi-apps.workers.dev/) · [本地启动](development/GETTING_STARTED.md) · [开发手册](development/README.md) · [二维码演示](QR_DEMO_DEPLOYMENT.md)

## 从一个任务开始

| 我想做什么 | 先读 | 继续查看 |
|---|---|---|
| 试一次购物清单检查 | [交互流程](UX_FLOWS.md) | [页面与宠物互动](FRONTEND_EXPERIENCE_DESIGN.md) |
| 理解为什么提醒先吃某件食物 | [优先级和提醒规则](PLANNING_ALGORITHM.md) | [食物、任务与计划同步](STATE_INTERACTION_MODEL.md) |
| 核对一次行动如何影响宠物 | [宠物状态和计分](PET_STATE_AND_GAMIFICATION.md) | [数据模型](DATA_MODEL.md) |
| 接入小票或图片识别 | [识别与候选确认](AI_AND_OCR_PIPELINE.md) | [实际配置与隐私](development/ENVIRONMENT.md) |
| 验证改动并发布 | [测试和 CI](development/TESTING_AND_CI.md) | [部署与回滚](development/DEPLOYMENT.md) |

## 产品与设计资料

以下资料记录需求、设计方案和早期演示计划。现行命令和上线方式以[开发手册](development/README.md)为准。

- **产品**　[项目范围](PROJECT_SCOPE.md) · [产品需求](PRODUCT_REQUIREMENTS.md) · [测试计划](TEST_PLAN.md)
- **工程**　[技术设计](TECHNICAL_DESIGN.md) · [模块契约](development/MODULE_CONTRACTS.md) · [前端存储](development/STATE_AND_STORAGE.md)
- **历程**　[产品转向与演示策略](PRODUCT_PIVOT_AND_TOP3_PLAN.md) · [开发排期](DEVELOPMENT_ROADMAP.md) · [参考资料](REFERENCES.md)
- **维护**　[文档复核记录](DOCUMENTATION_REVIEW.md) · [复核清单](REVIEW_CHECKLIST.md)

修改产品规则时，同步更新相关验收场景和测试。识别候选应允许人工确认和修正，购买建议应给出原因，食品日期提示不能代替安全判断。
