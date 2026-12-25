import { beforeEach, describe, expect, it } from "vitest";
import type { InventoryItemDraft } from "../../types/domain";
import { demoItems, demoPet } from "../../data/demoData";
import { usePetStore } from "./usePetStore";

const manualDraft: InventoryItemDraft = {
  name: "Test milk",
  category: "dairy",
  quantity: 1,
  unit: "l",
  storageLocation: "fridge",
  purchaseDate: "2026-07-11",
  suggestedUseByDate: "2026-07-12",
};

describe("usePetStore state transitions", () => {
  beforeEach(() => {
    usePetStore.getState().resetDemo();
  });

  it("rejects invalid adds, edits and partial uses without recording rewards or activity", () => {
    const before = usePetStore.getState();
    const milk = before.items[0];
    for (const quantity of [0, -1, NaN, Infinity]) {
      before.addManualItem({ ...manualDraft, quantity });
      before.updateInventoryItem(milk, { name: "Changed", quantity });
      before.recordAction(milk, "partially_used", quantity);
    }
    before.recordAction(milk, "partially_used");
    expect(usePetStore.getState()).toBe(before);
  });

  it("uses the current quantity and metadata when an old view submits another partial use", () => {
    usePetStore.getState().addManualItem({ ...manualDraft, quantity: 1.25 });
    const { items: [milk], recordAction, updateInventoryItem } = usePetStore.getState();
    updateInventoryItem(milk, { name: "Fresh milk" });
    recordAction(milk, "partially_used", 0.25);
    recordAction(milk, "partially_used", 0.5);
    expect(usePetStore.getState().items[0]).toMatchObject({
      name: "Fresh milk", quantity: 0.5, status: "active",
    });
    recordAction(milk, "partially_used", 1);
    expect(usePetStore.getState().items[0]).toMatchObject({ quantity: 0, status: "used" });
    expect(usePetStore.getState().actions[0]).toMatchObject({ quantity: 0.5, type: "used" });
  });

  it.each(["used", "discarded", "shared"] as const)("does not restore %s food via stale actions", (type) => {
    const { items: [item], recordAction } = usePetStore.getState();
    recordAction(item, type);
    const done = usePetStore.getState();
    recordAction(item, "partially_used", 0.25);
    recordAction(item, "frozen");
    recordAction(item, type);
    expect(usePetStore.getState()).toBe(done);
  });

  it("ignores stale actions and edits after clearing inventory", () => {
    const before = usePetStore.getState();
    before.clearAll();
    const cleared = usePetStore.getState();
    before.recordAction(before.items[0], "used");
    before.updateInventoryItem(before.items[0], { quantity: 2 });
    expect(usePetStore.getState()).toBe(cleared);
  });

  it("does not restore the previous amount when a stale edit follows partial use", () => {
    const { items: [item], recordAction, updateInventoryItem } = usePetStore.getState();
    recordAction(item, "partially_used", 0.25);
    const afterUse = usePetStore.getState();
    updateInventoryItem(item, { name: "Old draft", quantity: item.quantity });
    expect(usePetStore.getState()).toBe(afterUse);
  });

  it("adds an item without claiming a pet score that did not happen", () => {
    const startTrust = usePetStore.getState().pet.trust;

    usePetStore.getState().addManualItem(manualDraft);

    const state = usePetStore.getState();
    expect(state.items[0].name).toBe("Test milk");
    expect(state.pet.trust).toBe(startTrust);
    expect(state.lastToast).toBe("Test milk added for planning.");
  });

  it("upgrades partial use to used when the action consumes the remainder", () => {
    const item = demoItems.find((candidate) => candidate.id === "item-spinach");
    if (!item) throw new Error("Missing demo spinach item.");

    usePetStore
      .getState()
      .recordAction(item, "partially_used", item.quantity, "Used all from mission.", "2026-07-11");

    const state = usePetStore.getState();
    const updatedItem = state.items.find((candidate) => candidate.id === item.id);
    expect(updatedItem?.status).toBe("used");
    expect(updatedItem?.quantity).toBe(0);
    expect(state.actions[0]).toMatchObject({
      itemId: item.id,
      type: "used",
      quantity: item.quantity,
    });
    expect(state.pet.health).toBe(demoPet.health + 10);
    expect(state.lastToast).toContain("Spinach rescued. Pet health +10");
  });

  it("records inventory date and quantity edits as scoring actions", () => {
    const item = demoItems.find((candidate) => candidate.id === "item-spinach");
    if (!item) throw new Error("Missing demo spinach item.");

    usePetStore.getState().updateInventoryItem(
      item,
      {
        quantity: item.quantity + 1,
        suggestedUseByDate: "2026-07-13",
      },
      "2026-07-11",
    );

    const state = usePetStore.getState();
    expect(state.actions.map((action) => action.type).slice(0, 2)).toEqual([
      "date_adjusted",
      "quantity_adjusted",
    ]);
    expect(state.pet.trust).toBe(demoPet.trust + 5);
    expect(state.pet.mood).toBe(demoPet.mood + 2);
  });

  it("shows a negative score toast when food is discarded", () => {
    const item = demoItems.find((candidate) => candidate.id === "item-spinach");
    if (!item) throw new Error("Missing demo spinach item.");

    usePetStore.getState().recordAction(item, "discarded", undefined, "Unsafe to eat.", "2026-07-11");

    const state = usePetStore.getState();
    expect(state.items.find((candidate) => candidate.id === item.id)?.status).toBe("discarded");
    expect(state.actions[0]).toMatchObject({
      itemId: item.id,
      type: "discarded",
    });
    expect(state.lastToast).toBe("Spinach discarded. Pet mood -12");
  });

  it("shows a negative score toast when a guarded purchase is bought anyway", () => {
    usePetStore.getState().recordPurchaseDecision(
      {
        itemName: "Spinach",
        decision: "bought_anyway",
        reason: "Override duplicate warning.",
      },
      "2026-07-11",
    );

    const state = usePetStore.getState();
    expect(state.purchaseDecisions[0].decision).toBe("bought_anyway");
    expect(state.lastToast).toBe("Spinach bought anyway. Pet mood -3");
  });
});
