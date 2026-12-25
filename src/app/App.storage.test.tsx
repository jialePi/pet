import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePetStore } from "../lib/storage/usePetStore";
import App from "./App";

beforeEach(() => {
  usePetStore.getState().resetDemo();
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("warns on an unsaved clear instead of claiming success, then retries", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Inventory" }));
  const previous = localStorage.getItem("pet-mvp-store");
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Out of space", "QuotaExceededError");
  });
  await user.click(screen.getByRole("button", { name: "Clear local data" }));

  expect(screen.getByRole("alert")).toHaveTextContent("Changes are only in this tab.");
  expect(screen.queryByText("Local inventory cleared.")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Clear this session" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Download session" })).toBeVisible();
  expect(localStorage.getItem("pet-mvp-store")).toBe(previous);

  full.mockRestore();
  await user.click(screen.getByRole("button", { name: "Retry save" }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByText("Local inventory cleared.")).not.toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("pet-mvp-store")!).state.items).toEqual([]);
});

it("never saves just part of a receipt or its purchase decisions when quota runs out", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Check & Add" }));
  await user.click(screen.getByRole("button", { name: /Mock receipt/ }));
  await user.click(screen.getByRole("button", { name: "Confirm all active candidates" }));
  const key = "pet-mvp-store";
  const previous = localStorage.getItem(key)!;
  const initialCount = usePetStore.getState().items.length;
  const initialPet = usePetStore.getState().pet;
  const save = Storage.prototype.setItem;
  const limited = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage, name, value,
  ) {
    if (name === key && JSON.parse(value).state.items.length >= initialCount + 2) {
      throw new DOMException("Out of space", "QuotaExceededError");
    }
    save.call(this, name, value);
  });
  await user.click(screen.getByRole("button", { name: "Add all 2 items anyway" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Changes are only in this tab.");
  expect(localStorage.getItem(key)).toBe(previous);
  expect(limited).toHaveBeenCalledTimes(1);
  expect(usePetStore.getState().items).toHaveLength(initialCount + 2);
  limited.mockRestore();
  await user.click(screen.getByRole("button", { name: "Retry save" }));
  const restored = JSON.parse(localStorage.getItem(key)!).state;
  expect(restored.items).toHaveLength(initialCount + 2);
  expect(restored.purchaseDecisions).toHaveLength(2);
  expect(restored.pet.mood).toBe(initialPet.mood - 6);
  expect(restored.pet.trust).toBe(initialPet.trust - 4);
});
