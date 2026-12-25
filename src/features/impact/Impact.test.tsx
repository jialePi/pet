import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { calculateImpact } from "../../lib/impact/impact";
import { usePetStore } from "../../lib/storage/usePetStore";
import type { FoodActionType, PurchaseDecisionType } from "../../types/domain";
import { Impact } from "./Impact";

const today = "2026-07-11";

function record(type: FoodActionType, itemId = "item-spinach", quantity?: number) {
  const { items, recordAction } = usePetStore.getState();
  const item = items.find((candidate) => candidate.id === itemId);
  if (!item) throw new Error(`Missing demo item ${itemId}`);
  recordAction(item, type, quantity, undefined, today);
}

function decide(decision: PurchaseDecisionType) {
  usePetStore.getState().recordPurchaseDecision(
    { itemName: "Spinach", decision, reason: "Shopping review" },
    today,
  );
}

function metrics() {
  return calculateImpact(usePetStore.getState());
}

describe("Impact from pantry and shopping history", () => {
  beforeEach(() => usePetStore.getState().resetDemo());

  it("gives trust for checking inventory without claiming any waste avoided", () => {
    const trust = usePetStore.getState().pet.trust;
    decide("checked_inventory");
    expect(usePetStore.getState().pet.trust).toBe(trust + 3);
    record("checked");
    expect(metrics()).toMatchObject({
      savedItemCount: 0,
      duplicatePurchaseAvoidedCount: 0,
      shoppingCheckCount: 1,
      estimatedSavedWeightGrams: 0,
    });
  });

  it("only credits skipped and reduced purchases in a mixed shopping history", () => {
    decide("approved");
    decide("bought_anyway");
    decide("checked_inventory");
    decide("skipped_duplicate");
    decide("reduced_quantity");
    expect(metrics()).toMatchObject({
      shoppingCheckCount: 5,
      buyAnywayCount: 1,
      duplicatePurchaseAvoidedCount: 2,
      estimatedSavedWeightGrams: 600,
    });
  });

  it("shows one diverted item after freezing and then using it", () => {
    record("frozen");
    expect(metrics()).toMatchObject({ savedItemCount: 1, estimatedSavedWeightGrams: 200 });
    record("used");
    expect(metrics()).toMatchObject({ usedItemCount: 1, frozenItemCount: 1 });
    render(<Impact impact={metrics()} pet={usePetStore.getState().pet} />);
    expect(screen.getByText("1 item diverted")).toBeInTheDocument();
    expect(screen.getByText(/Estimated waste avoided: 250g/)).toBeInTheDocument();
  });

  it("counts partial uses and sharing the remainder once per inventory item", () => {
    record("partially_used", "item-yogurt", 1);
    record("partially_used", "item-yogurt", 1);
    expect(metrics()).toMatchObject({ savedItemCount: 1, estimatedSavedWeightGrams: 250 });
    record("shared", "item-yogurt");
    record("shared");
    expect(metrics()).toMatchObject({
      savedItemCount: 2,
      sharedItemCount: 2,
      estimatedSavedWeightGrams: 500,
    });
  });

  it("removes provisional freezing credit if food is discarded", () => {
    record("frozen");
    record("discarded");
    expect(metrics()).toMatchObject({
      savedItemCount: 0,
      discardedItemCount: 1,
      estimatedSavedWeightGrams: 0,
    });
    render(<Impact impact={metrics()} pet={usePetStore.getState().pet} />);
    expect(screen.getByText("Items discarded").closest("article")).toHaveTextContent("1");
  });

  it("keeps partial use credit when only the remainder is discarded", () => {
    record("partially_used", "item-yogurt", 1);
    record("frozen", "item-yogurt");
    record("discarded", "item-yogurt");
    expect(metrics()).toMatchObject({
      savedItemCount: 1,
      discardedItemCount: 1,
      estimatedSavedWeightGrams: 250,
    });
  });
});
