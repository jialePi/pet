# 状态和存储

## 状态分类

| 类型 | 示例 | 当前存储位置 |
| --- | --- | --- |
| 持久领域数据 | 库存、行动历史、购买决策、宠物状态 | Zustand persist / localStorage |
| 派生数据 | Today missions、风险等级、AI daily plan、影响指标 | 内存计算 |
| UI 状态 | 表单输入、当前 view、modal、AI plan step progress | React state |
| 用户偏好 | demo date、默认储存位置等 | 当前为 React/local state；后续可持久化 |

## Source of Truth

当前 source of truth 是：

- `InventoryItem[]`
- `FoodAction[]`
- `PurchaseDecisionEvent[]`
- `PetState`
- demo `today`

以下数据不应作为权威状态长期保存：

- `RiskLevel`
- `PlanItem`
- `MissionCard`
- `AiDailyPlanResponse`
- AI recipe step completion
- impact metrics

这些数据应由 source of truth 重新计算。

## 当前实现

当前实现使用 `zustand` + `persist`：

```text
lib/storage/usePetStore.ts
lib/storage/pantryStorage.ts
```

持久化内容：

- `items`
- `actions`
- `purchaseDecisions`
- `pet`

注意：

- 公开 MVP 为本地 demo，不处理账号、多设备同步或服务端持久化。
- 保留 `pet-mvp-store` 的 v0 格式。旧记录缺少 `purchaseDecisions` 时读取为空数组。只恢复上述四项，忽略旧的 `lastToast`、`petReaction` 等临时字段。
- demo date 当前在 `App` state 中，不持久化。

### 存储异常与恢复

- 每次确认的商品、购买决策和宠物分数只写一次。空间不足时整批保留在当前标签页，持久记录保持原样。释放空间后选择 **Retry save** 保存最新快照，已有操作不会重复计分。
- 浏览器阻止读取时，以演示数据开始临时会话。恢复权限后仅在原键仍为空时允许保存。若发现已有记录，先下载本次会话，再刷新页面读取原库存。
- JSON 损坏、记录结构无效或版本不受支持时暂停写入。重算、清空和恢复演示数据均不会覆盖原记录。此时 **Clear this session** 只清空内存。
- 每次写入前核对上次读取或保存的原文。发现外部更改时暂停写入，不自动合并。此检查无法锁定同时写入的两个标签页。
- 警告出现时，**Download session** 可将当前会话的四项领域数据下载为本地 JSON。文件可能包含私人库存和备注，请妥善保管。下载不包含原始损坏内容、图片或 AI 设置。当前界面不支持导入该文件。

## 状态迁移规则

库存动作应通过 `lib/storage/inventoryUsage.ts` 处理：

- `partially_used`: 扣减数量；剩余为 0 时转为 `used`。
- `checked`: 不改变库存状态或数量，只记录用户完成质量/日期检查。
- `date_adjusted`: 不改变库存状态，记录建议使用日期被修正。
- `quantity_adjusted`: 不改变库存状态，记录数量被修正。
- `used`: 转为 `used`。
- `frozen`: 转为 `frozen`，数量不变，`storageLocation` 改为 `freezer`。
- `shared`: 转为 `shared`。
- `discarded`: 转为 `discarded`。

不要在 UI 组件中手写这些迁移。

## 派生数据同步

### Today missions

由 `generatePlan({ items, actions, today })` 派生。

- 只使用 `active` items。
- `frozen` items 保留在 inventory，但不进入 urgent missions。
- `checked` 不会移除 mission；它让同一个 active item 在重算后进入后续决策。

### AI daily plan

AI daily plan 是临时执行层：

- 生成时读取当前 active items 和 missions。
- 库存变化后必须重新归一化。
- 引用已 frozen/used/shared/discarded item 的 usage task 必须移除。

### Pet state

宠物状态由 action 和 active high-risk items 推导更新：

- 冻结食物提升 energy/trust，但不继续制造 hungry 状态。
- 检查食物提升 trust，但不是 rescue completion，不增加 streak。
- 修正日期或数量提升 trust，但不是 rescue completion，不增加 streak。
- 添加新物品只创建 planning 输入，不直接改变 pet score。
- 没有 active high-risk item 时不惩罚用户。
- 演示日期回退到已计分日期之前时，计划和外观仍随日期变化。连续天数和临期扣分不会倒退重算，新记录的行动仍计入相应的属性变化。
- 已计分的行动编号随行动记录一起保留，防止超过 200 条后旧行动被重复计分。清空或重置时一起清除。

## 清除数据

UI 应提供：

- 清空本地库存和行动。
- 恢复 demo 数据。
- 重置宠物状态。

清除操作只影响当前浏览器。

## 后续 IndexedDB 迁移

如果后续需要 IndexedDB/Dexie，应新增 schema：

```text
inventoryItems: id, status, category, suggestedUseByDate, storageLocation, updatedAt
foodActions: id, itemId, type, occurredAt
petState: id, lastUpdatedAt
settings: key
```

迁移要求：

- 增加版本号。
- 写迁移逻辑。
- 保留旧 demo 数据兼容。
- 更新 [../DATA_MODEL.md](../DATA_MODEL.md) 和测试计划。

## 图片存储

MVP 默认不持久化图片二进制。

可选策略：

- 只保留文件名和识别结果。
- 使用 object URL 做本次会话预览。
- 增强版再使用对象存储。

小票原图可能包含隐私信息，不应默认长期保存。
