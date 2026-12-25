import { z } from "zod";
import { create } from "zustand";
import type { PersistStorage, StorageValue } from "zustand/middleware";

const unit = z.enum(["item", "bag", "box", "bottle", "can", "g", "kg", "ml", "l", "serving", "unknown"]);
const number = z.number().finite();
const text = z.string();
const id = text.min(1);

const item = z.object({
  id,
  name: text,
  normalizedName: text.optional(),
  category: z.enum(["produce", "dairy", "meat", "seafood", "bakery", "pantry", "frozen", "prepared", "beverage", "other"]),
  quantity: number.nonnegative(),
  unit,
  storageLocation: z.enum(["fridge", "freezer", "pantry", "counter", "unknown"]),
  purchaseDate: text.optional(),
  suggestedUseByDate: text.optional(),
  labelDate: text.optional(),
  labelDateType: z.enum(["best_if_used_by", "use_by", "sell_by", "freeze_by", "unknown"]).optional(),
  openedDate: text.optional(),
  source: z.enum(["manual", "receipt_ocr", "food_photo", "barcode", "demo_seed"]),
  confidence: z.object({
    name: number,
    category: number,
    quantity: number,
    purchaseDate: number,
    suggestedUseByDate: number,
    storageLocation: number,
  }).partial(),
  status: z.enum(["active", "used", "frozen", "shared", "discarded", "deleted"]),
  notes: text.optional(),
  createdAt: text,
  updatedAt: text,
});

// Keep the v0 envelope, but never let a saved UI field or method name enter the store.
const savedPantry = z.object({
  version: z.literal(0).optional(),
  state: z.object({
    items: z.array(item),
    actions: z.array(z.object({
      id,
      itemId: id,
      type: z.enum(["used", "partially_used", "frozen", "shared", "discarded", "checked", "date_adjusted", "quantity_adjusted"]),
      quantity: number.nonnegative(),
      unit,
      occurredAt: text,
      note: text.optional(),
    })),
    purchaseDecisions: z.array(z.object({
      id,
      itemName: text,
      decision: z.enum(["skipped_duplicate", "reduced_quantity", "checked_inventory", "bought_anyway", "approved"]),
      reason: text,
      occurredAt: text,
    })).default([]),
    pet: z.object({
      id,
      health: number,
      mood: number,
      energy: number,
      trust: number,
      streakDays: number,
      stage: z.enum(["egg", "baby", "grown"]),
      visualState: z.enum(["happy", "calm", "hungry", "tired", "sad", "sick"]),
      lastUpdatedAt: text,
      lastScoredActionIds: z.array(id).optional(),
      lastStreakDate: text.optional(),
      lastRiskPenaltyDate: text.optional(),
    }),
  }),
});

type Pantry = z.infer<typeof savedPantry>["state"];
type StorageIssue = "invalid" | "changed" | "read" | "write";

// Keep failures outside persist, otherwise reporting a failed save triggers another save.
export const useStorageIssue = create<StorageIssue | null>(() => null);
let lastSaved: string | null = null;

export function canRetrySave(issue: StorageIssue | null) {
  return issue === "read" || issue === "write";
}

export function pantrySnapshot({ items, actions, purchaseDecisions, pet }: Pantry): Pantry {
  return { items, actions, purchaseDecisions, pet };
}

function write(name: string, value: StorageValue<Pantry> | null) {
  if (useStorageIssue.getState()) return;
  try {
    const raw = value === null ? null : JSON.stringify(value);
    // Also guard retries after a failed initial read: only a missing key is safe then.
    if (localStorage.getItem(name) !== lastSaved) {
      useStorageIssue.setState("changed");
      return;
    }
    if (raw === null) localStorage.removeItem(name);
    else if (raw !== lastSaved) localStorage.setItem(name, raw);
    lastSaved = raw;
  } catch {
    useStorageIssue.setState("write");
  }
}

export const pantryStorage: PersistStorage<Pantry> = {
  getItem(name) {
    let raw: string | null;
    try {
      raw = localStorage.getItem(name);
    } catch {
      lastSaved = null;
      useStorageIssue.setState("read");
      return null;
    }
    try {
      const value = raw === null ? null : savedPantry.parse(JSON.parse(raw));
      lastSaved = raw;
      useStorageIssue.setState(null);
      return value;
    } catch {
      lastSaved = null;
      useStorageIssue.setState("invalid");
      return null;
    }
  },
  setItem: write,
  removeItem: (name) => write(name, null),
};

export function downloadSession(state: Pantry) {
  const json = JSON.stringify({ version: 0, state: pantrySnapshot(state) });
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "ecopaw-session.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
