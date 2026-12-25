import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoItems, demoPet } from "../../data/demoData";

const key = "pet-mvp-store";
const today = "2026-07-11";
const sample = { items: demoItems.slice(0, 1), actions: [], pet: demoPet };
const original = JSON.stringify({ version: 0, state: sample });

async function boot() {
  vi.resetModules();
  const { usePetStore } = await import("./usePetStore");
  usePetStore.getState().recalculatePet(today);
  return usePetStore;
}

async function issue() {
  const { useStorageIssue } = await import("./pantryStorage");
  return useStorageIssue.getState();
}

describe("pantry persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(key, original);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it.each([
    "{broken JSON",
    JSON.stringify({ state: { ...sample, items: [null] } }),
    JSON.stringify({ state: { ...sample, actions: [{ id: "a", type: "unknown" }] } }),
    JSON.stringify({ state: { ...sample, purchaseDecisions: [null] } }),
    JSON.stringify({ state: { ...sample, pet: { ...demoPet, lastScoredActionIds: 12 } } }),
    JSON.stringify({ state: sample, version: 500 }),
  ])("keeps the original bytes when the saved pantry cannot be loaded, case %#", async (raw) => {
    localStorage.setItem(key, raw);
    const store = await boot();
    store.getState().clearAll();
    store.getState().retrySave();
    store.persist.clearStorage();
    expect(await issue()).toBe("invalid");
    expect(localStorage.getItem(key)).toBe(raw);
  });

  it("keeps a temporary read error from overwriting a saved pantry on the next write", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementationOnce(() => {
      throw new DOMException("Access blocked", "SecurityError");
    });
    const store = await boot();
    expect(await issue()).toBe("read");
    store.getState().resetDemo();
    store.getState().retrySave();
    expect(await issue()).toBe("changed");
    expect(localStorage.getItem(key)).toBe(original);
  });

  it("recovers from disabled storage on a first visit when the key is still empty", async () => {
    localStorage.clear();
    const blocked = vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("Access blocked", "SecurityError");
    });
    const store = await boot();
    store.getState().clearAll();
    expect(await issue()).toBe("read");
    blocked.mockRestore();
    store.getState().retrySave();
    expect(await issue()).toBeNull();
    expect((await boot()).getState().items).toEqual([]);
  });

  it("keeps unsaved changes in memory, then retries with the latest snapshot", async () => {
    const store = await boot();
    const previous = localStorage.getItem(key);
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Out of space", "QuotaExceededError");
    });
    store.getState().recordAction(store.getState().items[0], "used", undefined, undefined, today);
    expect(store.getState().items[0].status).toBe("used");
    store.getState().recordPurchaseDecision({
      itemName: "Milk", decision: "checked_inventory", reason: "Test",
    }, today);
    expect(await issue()).toBe("write");
    expect(blocked).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(key)).toBe(previous);
    blocked.mockRestore();
    store.getState().retrySave();
    expect(await issue()).toBeNull();
    expect(store.getState().lastToast).toBeUndefined();
    const restored = (await boot()).getState();
    expect(restored.items[0].status).toBe("used");
    expect(restored.actions).toHaveLength(1);
    expect(restored.purchaseDecisions[0].itemName).toBe("Milk");
  });

  it("does not clobber another tab's changes", async () => {
    const store = await boot();
    const other = JSON.stringify({ state: { ...sample, items: [] }, version: 0 });
    localStorage.setItem(key, other);
    store.getState().resetDemo();
    store.getState().retrySave();
    expect(await issue()).toBe("changed");
    expect(localStorage.getItem(key)).toBe(other);
  });

  it("restores older pantries without resurrecting toasts or replacing store methods", async () => {
    localStorage.setItem(key, JSON.stringify({
      state: { ...sample, lastToast: "old", clearAll: null, petReaction: null },
      version: 0,
    }));
    const store = await boot();
    expect(store.getState().items).toEqual(sample.items);
    expect(store.getState().purchaseDecisions).toEqual([]);
    expect(store.getState().lastToast).toBeUndefined();
    expect(store.getState().petReaction.mode).toBe("waiting");
    expect(Object.keys(JSON.parse(localStorage.getItem(key)!).state).sort())
      .toEqual(["actions", "items", "pet", "purchaseDecisions"]);
    store.getState().clearAll();
    expect((await boot()).getState().items).toEqual([]);
  });
});
