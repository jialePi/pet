import type { FoodActionType, InventoryItem } from "../../types/domain";

export type InventoryUsageResult = {
  item: InventoryItem;
  actionQuantity: number;
};

export function isPositiveQuantity(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function isValidDraft(draft: Pick<InventoryItem, "name" | "quantity">): boolean {
  return !!draft.name.trim() && isPositiveQuantity(draft.quantity);
}

export function applyInventoryAction(
  item: InventoryItem,
  type: FoodActionType,
  requestedQuantity?: number,
): InventoryUsageResult {
  // Whole-item actions omit the amount. Partial use must be explicit.
  if (
    !isPositiveQuantity(item.quantity) ||
    (requestedQuantity !== undefined && !isPositiveQuantity(requestedQuantity)) ||
    (type === "partially_used" && requestedQuantity === undefined) ||
    (item.status !== "active" &&
      !(item.status === "frozen" && ["used", "shared", "discarded"].includes(type)))
  ) {
    return { item, actionQuantity: 0 };
  }
  const actionQuantity = Math.min(requestedQuantity ?? item.quantity, item.quantity);
  const now = new Date().toISOString();

  if (type === "partially_used") {
    // Avoid displaying 0.30000000000000004 after using 0.1 of 0.4. Significant
    // digits preserve small weights without imposing a fixed unit or step.
    const remainingQuantity = Number((item.quantity - actionQuantity).toPrecision(15));
    if (remainingQuantity >= item.quantity) return { item, actionQuantity: 0 };
    return {
      actionQuantity,
      item: {
        ...item,
        quantity: remainingQuantity,
        status: remainingQuantity > 0 ? "active" : "used",
        updatedAt: now,
      },
    };
  }

  return {
    actionQuantity,
    item: {
      ...item,
      status:
        type === "used"
          ? "used"
          : type === "frozen"
            ? "frozen"
            : type === "shared"
              ? "shared"
              : type === "discarded"
                ? "discarded"
                : item.status,
      storageLocation: type === "frozen" ? "freezer" : item.storageLocation,
      updatedAt: now,
    },
  };
}
