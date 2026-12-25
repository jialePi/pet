import { describe, expect, it } from "vitest";
import type { InventoryItem } from "../../types/domain";
import { applyInventoryAction } from "./inventoryUsage";

const milk: InventoryItem = {
  id: "milk",
  name: "Milk",
  category: "dairy",
  quantity: 3,
  unit: "l",
  storageLocation: "fridge",
  purchaseDate: "2026-07-11",
  suggestedUseByDate: "2026-07-14",
  source: "manual",
  confidence: { name: 1, category: 1, quantity: 1, suggestedUseByDate: 1 },
  status: "active",
  createdAt: "2026-07-11T00:00:00.000Z",
  updatedAt: "2026-07-11T00:00:00.000Z",
};

describe("inventory usage", () => {
  it("treats invalid or missing partial quantities as no use", () => {
    for (const amount of [undefined, 0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = applyInventoryAction(milk, "partially_used", amount);
      expect(result.actionQuantity).toBe(0);
      expect(result.item).toBe(milk);
    }
  });

  it("keeps an item active when only part of it is used", () => {
    const result = applyInventoryAction(milk, "partially_used", 1);

    expect(result.actionQuantity).toBe(1);
    expect(result.item.quantity).toBe(2);
    expect(result.item.status).toBe("active");
  });

  it("finishes a decimal quantity without leaving floating-point residue", () => {
    const first = applyInventoryAction({ ...milk, quantity: 0.4 }, "partially_used", 0.1);
    expect(first.item.quantity).toBe(0.3);
    const last = applyInventoryAction(first.item, "partially_used", 0.3);
    expect(last.item).toMatchObject({ quantity: 0, status: "used" });
  });

  it("marks an item used when the requested amount consumes the remainder", () => {
    const result = applyInventoryAction(milk, "partially_used", 3);

    expect(result.actionQuantity).toBe(3);
    expect(result.item.quantity).toBe(0);
    expect(result.item.status).toBe("used");
  });

  it("caps partial usage at the available quantity", () => {
    const result = applyInventoryAction(milk, "partially_used", 10);

    expect(result.actionQuantity).toBe(3);
    expect(result.item.quantity).toBe(0);
    expect(result.item.status).toBe("used");
  });

  it("keeps quantity when an item is frozen", () => {
    const result = applyInventoryAction(milk, "frozen");

    expect(result.actionQuantity).toBe(3);
    expect(result.item.quantity).toBe(3);
    expect(result.item.status).toBe("frozen");
    expect(result.item.storageLocation).toBe("freezer");
  });

  it("keeps an item active when it is only checked", () => {
    const result = applyInventoryAction(milk, "checked");

    expect(result.item.quantity).toBe(3);
    expect(result.item.status).toBe("active");
  });
});
