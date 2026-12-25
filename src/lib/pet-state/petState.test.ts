import { describe, expect, it } from "vitest";
import type { FoodAction, InventoryItem } from "../../types/domain";
import { calculatePetState, initialPetState } from "./petState";

const urgentItem: InventoryItem = {
  id: "spinach",
  name: "Spinach",
  category: "produce",
  quantity: 1,
  unit: "bag",
  storageLocation: "fridge",
  purchaseDate: "2026-07-05",
  suggestedUseByDate: "2026-07-10",
  source: "manual",
  confidence: { suggestedUseByDate: 1 },
  status: "active",
  createdAt: "2026-07-05T00:00:00.000Z",
  updatedAt: "2026-07-05T00:00:00.000Z",
};

describe("pet state", () => {
  const today = "2026-07-10";
  const tomorrow = "2026-07-11";
  const action = (id: string, day: string, type: FoodAction["type"]): FoodAction => ({
    id, itemId: urgentItem.id, type, quantity: 1, unit: "bag", occurredAt: `${day}T10:00:00.000Z`,
  });

  it("keeps the streak stable across Next day, Reset to real today and reload", () => {
    const actions = [action("first", today, "used"), action("second", tomorrow, "shared")];
    let current = initialPetState();
    for (const day of [today, tomorrow, today, tomorrow, today]) {
      current = calculatePetState({ current, actions, items: [], today: day });
      current = JSON.parse(JSON.stringify(current));
    }
    expect(current.streakDays).toBe(2);
    expect(current.lastStreakDate).toBe(tomorrow);
    expect(current.health).toBe(86);
  });

  it("charges an urgent pantry once per day even after resetting the demo date", () => {
    const pantry = { items: [urgentItem], actions: [] };
    let current = initialPetState();
    for (const day of [today, tomorrow, today, tomorrow]) {
      current = calculatePetState({ ...pantry, current, today: day });
    }
    expect(current.mood).toBe(54);
    expect(current.health).toBe(65);
    expect(current.lastRiskPenaltyDate).toBe(tomorrow);
  });

  it("does not revive an old streak after a penalty, but credits a new rescue on the penalty day", () => {
    const actions = [action("first", today, "used")];
    const first = calculatePetState({ current: initialPetState(), today, actions, items: [] });
    const missed = calculatePetState({ current: first, today: tomorrow, actions, items: [urgentItem] });
    expect(missed.streakDays).toBe(0);
    const back = calculatePetState({ current: missed, today, actions, items: [urgentItem] });
    expect(back.streakDays).toBe(0);
    actions.push(action("next", tomorrow, "used"));
    const rescued = calculatePetState({ current: back, today: tomorrow, items: [], actions });
    expect(rescued.streakDays).toBe(1);
    expect(rescued.lastStreakDate).toBe(tomorrow);
  });

  it("does not reapply a saved action after the 200th action", () => {
    const actions = [action("old", today, "discarded"),
      ...Array.from({ length: 200 }, (_, i) => action(String(i), today, "checked"))];
    const current = calculatePetState({ current: initialPetState(), today, actions, items: [] });
    expect(current.health).toBe(60);
    const next = calculatePetState({ current, today, actions, items: [] });
    expect(next.health).toBe(current.health);
  });

  it("increases pet state when a plan action is completed", () => {
    const start = initialPetState("2026-07-10T00:00:00.000Z");
    const next = calculatePetState({
      current: start,
      items: [{ ...urgentItem, status: "used" }],
      actions: [
        {
          id: "action-1",
          itemId: urgentItem.id,
          type: "used",
          quantity: 1,
          unit: "bag",
          occurredAt: "2026-07-10T10:00:00.000Z",
        },
      ],
      today: "2026-07-10",
    });

    expect(next.health).toBeGreaterThan(start.health);
    expect(next.mood).toBeGreaterThan(start.mood);
    expect(next.streakDays).toBe(1);
  });

  it("does not score the same action or streak twice on the same day", () => {
    const start = initialPetState("2026-07-10T00:00:00.000Z");
    const actions = [
      {
        id: "action-1",
        itemId: urgentItem.id,
        type: "used" as const,
        quantity: 1,
        unit: "bag" as const,
        occurredAt: "2026-07-10T10:00:00.000Z",
      },
    ];
    const first = calculatePetState({
      current: start,
      items: [{ ...urgentItem, status: "used" }],
      actions,
      today: "2026-07-10",
    });
    const second = calculatePetState({
      current: first,
      items: [{ ...urgentItem, status: "used" }],
      actions,
      today: "2026-07-10",
    });

    expect(second.health).toBe(first.health);
    expect(second.mood).toBe(first.mood);
    expect(second.streakDays).toBe(1);
  });

  it("records checked actions without consuming the item or completing the rescue streak", () => {
    const start = {
      ...initialPetState("2026-07-10T00:00:00.000Z"),
      streakDays: 2,
      lastStreakDate: "2026-07-09",
    };
    const next = calculatePetState({
      current: start,
      items: [urgentItem],
      actions: [
        {
          id: "action-checked",
          itemId: urgentItem.id,
          type: "checked",
          quantity: 1,
          unit: "bag",
          occurredAt: "2026-07-10T10:00:00.000Z",
        },
      ],
      today: "2026-07-10",
    });

    expect(next.trust).toBeGreaterThan(start.trust);
    expect(next.streakDays).toBe(2);
    expect(next.lastStreakDate).toBe("2026-07-09");
    expect(next.lastRiskPenaltyDate).toBeUndefined();
  });

  it("does not punish inactivity when there are no high-risk items", () => {
    const start = initialPetState("2026-07-10T00:00:00.000Z");
    const next = calculatePetState({
      current: start,
      items: [],
      actions: [],
      today: "2026-07-10",
    });

    expect(next.mood).toBe(start.mood);
    expect(next.energy).toBe(start.energy);
  });

  it("clamps values to 0-100", () => {
    const start = {
      ...initialPetState("2026-07-10T00:00:00.000Z"),
      health: 99,
      mood: 99,
      energy: 99,
      trust: 99,
    };
    const next = calculatePetState({
      current: start,
      items: [{ ...urgentItem, status: "used" }],
      actions: [
        {
          id: "action-1",
          itemId: urgentItem.id,
          type: "shared",
          quantity: 1,
          unit: "bag",
          occurredAt: "2026-07-10T10:00:00.000Z",
        },
      ],
      today: "2026-07-10",
    });

    expect(next.health).toBeLessThanOrEqual(100);
    expect(next.mood).toBeLessThanOrEqual(100);
    expect(next.energy).toBeLessThanOrEqual(100);
    expect(next.trust).toBeLessThanOrEqual(100);
  });
});
