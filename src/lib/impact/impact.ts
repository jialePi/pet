import type {
  FoodAction,
  ImpactMetrics,
  InventoryItem,
  PetState,
  PurchaseDecisionEvent,
} from "../../types/domain";

export const estimatedGrams = {
  usedOrShared: 250,
  frozen: 200,
  avoidedPurchase: 300,
} as const;

export function calculateImpact(input: {
  items: InventoryItem[];
  actions: FoodAction[];
  purchaseDecisions?: PurchaseDecisionEvent[];
  pet: PetState;
}): ImpactMetrics {
  const used = new Set<string>();
  const frozen = new Set<string>();
  const shared = new Set<string>();
  const discarded = new Set<string>();
  for (const { itemId, type } of input.actions) {
    if (type === "used" || type === "partially_used") used.add(itemId);
    if (type === "frozen") frozen.add(itemId);
    if (type === "shared") shared.add(itemId);
    if (type === "discarded") discarded.add(itemId);
  }

  // A single item may appear in several activity cards. Freezing only adds
  // provisional credit until the food is used, shared, or discarded.
  const usedOrShared = new Set([...used, ...shared]);
  const frozenOnly = [...frozen].filter((id) => !usedOrShared.has(id) && !discarded.has(id));
  const purchaseDecisions = input.purchaseDecisions ?? [];
  const avoidedDecisions = purchaseDecisions.filter((event) =>
    ["skipped_duplicate", "reduced_quantity"].includes(event.decision),
  );
  const buyAnywayDecisions = purchaseDecisions.filter(
    (event) => event.decision === "bought_anyway",
  );

  return {
    savedItemCount: usedOrShared.size + frozenOnly.length,
    usedItemCount: used.size,
    discardedItemCount: discarded.size,
    frozenItemCount: frozen.size,
    sharedItemCount: shared.size,
    duplicatePurchaseAvoidedCount: avoidedDecisions.length,
    buyAnywayCount: buyAnywayDecisions.length,
    shoppingCheckCount: purchaseDecisions.length,
    estimatedSavedWeightGrams:
      usedOrShared.size * estimatedGrams.usedOrShared +
      frozenOnly.length * estimatedGrams.frozen +
      avoidedDecisions.length * estimatedGrams.avoidedPurchase,
    streakDays: input.pet.streakDays,
  };
}
