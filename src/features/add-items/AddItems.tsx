import { useState, type DragEvent } from "react";
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  PackagePlus,
  ScanSearch,
  ShieldAlert,
  ShoppingBasket,
} from "lucide-react";
import type {
  FoodCategory,
  InventoryItem,
  InventoryItemDraft,
  PurchaseDecisionType,
  QuantityUnit,
  RecognitionCandidate,
  StorageLocation,
} from "../../types/domain";
import type { View } from "../../app/types";
import { remoteAiEnabled } from "../../app/demoConfig";
import { QuantityInput } from "../../components/ui/QuantityInput";
import { isValidDraft } from "../../lib/storage/inventoryUsage";
import {
  mockPhotoCandidates,
  mockReceiptCandidates,
} from "../../lib/recognition/mockRecognition";
import type {
  RecognitionMode,
  RecognizeImageError,
  RecognizeImageResponse,
} from "../../lib/recognition/aiRecognition";
import {
  evaluatePurchaseGuard,
  reviewShoppingPlan,
  type ShoppingPlanReviewItem,
} from "../../lib/purchase-guard/purchaseGuard";
import { todayIso } from "../../lib/dates/dates";
import {
  createUserAiHeaders,
  type UserAiSettings,
} from "../../lib/ai/userAiSettings";

const categoryOptions: FoodCategory[] = [
  "produce",
  "dairy",
  "meat",
  "seafood",
  "bakery",
  "pantry",
  "frozen",
  "prepared",
  "beverage",
  "other",
];

const storageOptions: StorageLocation[] = [
  "fridge",
  "freezer",
  "pantry",
  "counter",
  "unknown",
];

const unitOptions: QuantityUnit[] = [
  "item",
  "bag",
  "box",
  "bottle",
  "can",
  "g",
  "kg",
  "ml",
  "l",
  "serving",
  "unknown",
];

type AddItemsProps = {
  items: InventoryItem[];
  onAdd: (draft: InventoryItemDraft) => void;
  onNavigate: (view: View) => void;
  onRecordPurchaseDecision: (input: {
    itemName: string;
    decision: PurchaseDecisionType;
    reason: string;
  }) => void;
  userAiSettings?: UserAiSettings;
};

export function AddItems({
  items,
  onAdd,
  onNavigate,
  onRecordPurchaseDecision,
  userAiSettings,
}: AddItemsProps) {
  const [draft, setDraft] = useState<InventoryItemDraft>({
    name: "",
    category: "produce",
    quantity: 1,
    unit: "item",
    storageLocation: "fridge",
    purchaseDate: todayIso(),
    suggestedUseByDate: todayIso(),
  });
  const [mockMode, setMockMode] = useState<"receipt" | "photo" | undefined>();
  const [aiMode, setAiMode] = useState<RecognitionMode>("receipt");
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [aiCandidates, setAiCandidates] = useState<RecognitionCandidate[]>([]);
  const [recognitionStatus, setRecognitionStatus] = useState<
    | { kind: "idle" }
    | { kind: "loading"; message: string }
    | { kind: "success"; message: string }
    | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [candidateDrafts, setCandidateDrafts] = useState<InventoryItemDraft[]>([]);
  const [shoppingPlanText, setShoppingPlanText] = useState(
    "spinach\nmilk\nice cream",
  );
  const [shoppingPlanResults, setShoppingPlanResults] = useState<
    ShoppingPlanReviewItem[]
  >([]);
  const [resolvedShoppingIds, setResolvedShoppingIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [rejectedCandidateIds, setRejectedCandidateIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [guard, setGuard] = useState<
    | {
        drafts: InventoryItemDraft[];
        warnings: { name: string; message: string }[];
        repeatedNames: string[];
      }
    | undefined
  >();
  const candidates = getVisibleCandidates(mockMode, aiCandidates).map((candidate, index) => ({
    candidate,
    draft: candidateDrafts[index] ?? candidateToDraft(candidate),
    rejected: rejectedCandidateIds.has(candidate.id),
  }));
  const activeDrafts = candidates.filter((row) => !row.rejected).map((row) => row.draft);

  function addReviewed(drafts: InventoryItemDraft[]) {
    for (const item of drafts) onAdd(item);
    setGuard(undefined);
    onNavigate("dashboard");
  }

  function guardedAdd(entries: InventoryItemDraft[]) {
    if (!entries.length || !entries.every(isValidDraft)) return;
    // Check the whole selection before committing even the first item.
    const drafts = entries.map((item) => ({ ...item, name: item.name.trim() }));
    const names = new Set<string>();
    const repeated = new Map<string, string>();
    const warnings = drafts.flatMap((item) => {
      const key = item.name.toLowerCase().replace(/\s+/g, " ");
      if (names.has(key)) repeated.set(key, item.name);
      names.add(key);
      const result = evaluatePurchaseGuard({ draft: item, activeItems: items });
      return result.blocked ? [{ name: item.name, message: result.message }] : [];
    });
    if (warnings.length || repeated.size) {
      setGuard({ drafts, warnings, repeatedNames: [...repeated.values()] });
      return;
    }
    addReviewed(drafts);
    return true;
  }

  function checkShoppingPlan() {
    const results = reviewShoppingPlan({
      text: shoppingPlanText,
      activeItems: items,
      today: todayIso(),
    });
    setShoppingPlanResults(results);
    setResolvedShoppingIds(new Set());
    setGuard(undefined);
  }

  function resolveShoppingDecision(id: string) {
    setResolvedShoppingIds((current) => new Set(current).add(id));
  }

  function recordShoppingDecision(
    result: ShoppingPlanReviewItem,
    decision: PurchaseDecisionType,
  ) {
    onRecordPurchaseDecision({
      itemName: result.draft.name,
      decision,
      reason: result.message,
    });
    resolveShoppingDecision(result.id);
  }

  function submit() {
    if (guardedAdd([draft])) {
      setDraft({ ...draft, name: "", quantity: 1 });
    }
  }

  function overrideGuardAdd() {
    if (!guard) return;
    for (const warning of guard.warnings) {
      onRecordPurchaseDecision({
        itemName: warning.name,
        decision: "bought_anyway",
        reason: warning.message,
      });
    }
    addReviewed(guard.drafts);
  }

  function loadCandidates(mode: "receipt" | "photo") {
    const candidates = mode === "receipt" ? mockReceiptCandidates : mockPhotoCandidates;
    setMockMode(mode);
    setAiCandidates([]);
    setCandidateDrafts(candidates.map(candidateToDraft));
    setRejectedCandidateIds(new Set());
    setGuard(undefined);
    setRecognitionStatus({ kind: "idle" });
  }

  async function recognizeImage(file: File) {
    setMockMode(undefined);
    setAiCandidates([]);
    setCandidateDrafts([]);
    setRejectedCandidateIds(new Set());
    setGuard(undefined);
    setRecognitionStatus({
      kind: "loading",
      message: `Recognizing ${aiMode === "receipt" ? "receipt" : "food photo"}...`,
    });

    if (!remoteAiEnabled || !userAiSettings) {
      loadCandidates(aiMode);
      setRecognitionStatus({
        kind: "success",
        message: `${file.name} accepted. Static QR demo uses stable mock recognition so every judge gets the same flow.`,
      });
      return;
    }

    try {
      const imageDataUrl = await fileToDataUrl(file);
      const response = await fetch("/api/recognize", {
        method: "POST",
        headers: createUserAiHeaders(userAiSettings),
        body: JSON.stringify({
          mode: aiMode,
          imageDataUrl,
          today: todayIso(),
        }),
      });
      const payload = (await response.json()) as
        | RecognizeImageResponse
        | RecognizeImageError;

      if (!response.ok || "error" in payload) {
        const fallback =
          "Use mock recognition for a stable demo, or configure GOOGLE_AI_API_KEY.";
        throw new Error(
          "error" in payload
            ? `${payload.error} ${payload.detail ?? fallback}`
            : fallback,
        );
      }

      setAiCandidates(payload.candidates);
      setCandidateDrafts(payload.candidates.map(candidateToDraft));
      setRecognitionStatus({
        kind: "success",
        message: `${payload.candidates.length} AI candidate${
          payload.candidates.length === 1 ? "" : "s"
        } returned by ${payload.model}. Review before adding.`,
      });
    } catch (error) {
      setRecognitionStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "AI recognition failed.",
      });
    }
  }

  function updateCandidateDraft(index: number, patch: Partial<InventoryItemDraft>) {
    setCandidateDrafts((current) =>
      current.map((candidateDraft, candidateIndex) =>
        candidateIndex === index ? { ...candidateDraft, ...patch } : candidateDraft,
      ),
    );
  }

  function rejectCandidate(candidateId: string) {
    setGuard(undefined);
    setRejectedCandidateIds((current) => new Set(current).add(candidateId));
  }

  return (
    <section className="add-layout" onChangeCapture={() => guard && setGuard(undefined)}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">Prevent waste before it starts</span>
          <h1>Check & Add</h1>
        </div>
      </div>

      <section className="shopping-plan-panel" aria-labelledby="shopping-plan-title">
        <div className="shopping-plan-copy">
          <span className="eyebrow">Before buying</span>
          <h2 id="shopping-plan-title">Check your shopping list</h2>
          <p>
            Paste what you plan to buy. The pet looks for duplicate food,
            risky extras, and items you should use before adding more.
          </p>
        </div>
        <div className="shopping-plan-input">
          <label>
            Shopping list
            <textarea
              value={shoppingPlanText}
              onChange={(event) => setShoppingPlanText(event.target.value)}
              rows={4}
              placeholder="spinach&#10;2 milk&#10;ice cream"
            />
          </label>
          <button
            className="primary"
            onClick={checkShoppingPlan}
            disabled={!shoppingPlanText.trim()}
          >
            <ShoppingBasket aria-hidden="true" /> Check list
          </button>
        </div>
        {shoppingPlanResults.length > 0 && (
          <div className="shopping-results" aria-label="Shopping plan review">
            {shoppingPlanResults.map((result) => (
              <ShoppingPlanCard
                key={result.id}
                result={result}
                resolved={resolvedShoppingIds.has(result.id)}
                onResolve={(decision) => recordShoppingDecision(result, decision)}
                onAddAnyway={() => {
                  if (!isValidDraft(result.draft)) return;
                  onRecordPurchaseDecision({
                    itemName: result.draft.name,
                    decision: result.decision === "ok" ? "approved" : "bought_anyway",
                    reason: result.message,
                  });
                  addReviewed([result.draft]);
                }}
                onReviewInventory={() => {
                  recordShoppingDecision(result, "checked_inventory");
                  onNavigate("inventory");
                }}
              />
            ))}
          </div>
        )}
      </section>

      <div className="subsection-heading">
        <div>
          <span className="eyebrow">After buying or checking the fridge</span>
          <h2>Scan food</h2>
        </div>
      </div>

      <div className="upload-grid">
        <AiImageDropzone
          aiMode={aiMode}
          isDragging={isDraggingImage}
          onModeChange={setAiMode}
          onDraggingChange={setIsDraggingImage}
          onFile={(file) => void recognizeImage(file)}
        />
        <button className="upload-card" onClick={() => loadCandidates("receipt")}>
          <ClipboardList aria-hidden="true" />
          <strong>Mock receipt</strong>
          <span>Preview OCR candidates from a receipt.</span>
        </button>
        <button className="upload-card" onClick={() => loadCandidates("photo")}>
          <Camera aria-hidden="true" />
          <strong>Mock food photo</strong>
          <span>Preview image recognition candidates.</span>
        </button>
      </div>

      {recognitionStatus.kind !== "idle" && (
        <section
          className={`recognition-status ${recognitionStatus.kind}`}
          role={recognitionStatus.kind === "error" ? "alert" : "status"}
        >
          {recognitionStatus.message}
        </section>
      )}

      {guard && (
        <section className="purchase-guard" role="alert" aria-live="polite">
          <div className="guard-icon">
            <ShieldAlert aria-hidden="true" />
          </div>
          <div>
            <span className="eyebrow">Review before adding</span>
            <h2>{guard.warnings.length ? "Pause. This could become waste." : "Check repeated items"}</h2>
            {guard.repeatedNames.length > 0 && (
              <p>
                Check repeated entries for {guard.repeatedNames.join(", ")}.
                Reject extra rows below or confirm to keep every row.
              </p>
            )}
            {guard.warnings.map((warning, index) => (
              <p key={index}><strong>{warning.name}</strong> — {warning.message}</p>
            ))}
            {guard.warnings.length > 0 && (
              <p className="privacy-note">
                Review your current inventory first. Buying anyway records an override.
              </p>
            )}
            <div className="action-row">
              {guard.warnings.length > 0 && (
                <button className="primary" onClick={() => onNavigate("inventory")}>
                  Open inventory
                </button>
              )}
              <button className="override-button" onClick={overrideGuardAdd}>
                {guard.warnings.length === 0
                  ? `Keep all ${guard.drafts.length} items`
                  : guard.drafts.length > 1
                    ? `Add all ${guard.drafts.length} items anyway`
                    : "Buy anyway"}
              </button>
              <button onClick={() => setGuard(undefined)}>Cancel</button>
            </div>
          </div>
        </section>
      )}

      {(mockMode || aiCandidates.length > 0) && (
        <section className="candidate-panel">
          <h2>{getCandidatePanelTitle(mockMode, aiCandidates.length, aiMode)}</h2>
          <p className="privacy-note">
            Review every AI or OCR suggestion before adding it. Suggested dates are planning hints, not safety guarantees.
          </p>
          <div className="candidate-list">
            {candidates.map(({ candidate, draft, rejected }, index) => (
              <CandidateEditor
                key={candidate.id}
                candidate={candidate}
                draft={draft}
                rejected={rejected}
                onChange={(patch) => updateCandidateDraft(index, patch)}
                onReject={() => rejectCandidate(candidate.id)}
                onConfirm={() => guardedAdd([draft])}
              />
            ))}
          </div>
          <div className="action-row">
            <button
              className="primary"
              disabled={!activeDrafts.length || !activeDrafts.every(isValidDraft)}
              onClick={() => guardedAdd(activeDrafts)}
            >
              Confirm all active candidates
            </button>
          </div>
        </section>
      )}

      <section className="manual-form" aria-label="Manual item form">
        <h2>Add food</h2>
        <label>
          Name
          <input
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            placeholder="Spinach"
          />
        </label>
        <div className="form-grid">
          <label>
            Category
            <select
              value={draft.category}
              onChange={(event) =>
                setDraft({ ...draft, category: event.target.value as FoodCategory })
              }
            >
              {categoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <QuantityInput value={draft.quantity} onChange={(quantity) => setDraft({ ...draft, quantity })} />
          <label>
            Unit
            <select
              value={draft.unit}
              onChange={(event) =>
                setDraft({ ...draft, unit: event.target.value as QuantityUnit })
              }
            >
              {unitOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            Storage
            <select
              value={draft.storageLocation}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  storageLocation: event.target.value as StorageLocation,
                })
              }
            >
              {storageOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            Purchase date
            <input
              type="date"
              value={draft.purchaseDate}
              onChange={(event) =>
                setDraft({ ...draft, purchaseDate: event.target.value })
              }
            />
          </label>
          <label>
            Suggested use date
            <input
              type="date"
              value={draft.suggestedUseByDate}
              onChange={(event) =>
                setDraft({ ...draft, suggestedUseByDate: event.target.value })
              }
            />
          </label>
        </div>
        <button className="primary" onClick={submit} disabled={!isValidDraft(draft)}>
          <PackagePlus aria-hidden="true" /> Add food
        </button>
      </section>
    </section>
  );
}

function ShoppingPlanCard({
  result,
  resolved,
  onResolve,
  onAddAnyway,
  onReviewInventory,
}: {
  result: ShoppingPlanReviewItem;
  resolved: boolean;
  onResolve: (decision: PurchaseDecisionType) => void;
  onAddAnyway: () => void;
  onReviewInventory: () => void;
}) {
  const decisionLabel = {
    skip: "Skip",
    reduce: "Reduce",
    check: "Check first",
    ok: "Looks ok",
  } satisfies Record<ShoppingPlanReviewItem["decision"], string>;

  return (
    <article className={`shopping-result-card ${result.decision} ${resolved ? "resolved" : ""}`}>
      <div className="shopping-result-topline">
        <span className="risk-chip">{decisionLabel[result.decision]}</span>
        {resolved && (
          <span className="status-chip">
            <CheckCircle2 aria-hidden="true" /> Decision made
          </span>
        )}
      </div>
      <h3>{result.draft.name}</h3>
      <p>{result.petLine}</p>
      <p className="suggestion">{result.nextStep}</p>
      <div className="action-row">
        {result.decision === "ok" ? (
          <button className="primary" onClick={onAddAnyway}>
            Add to inventory
          </button>
        ) : (
          <>
            <button
              className="primary"
              onClick={() =>
                onResolve(
                  result.decision === "reduce"
                    ? "reduced_quantity"
                    : result.decision === "check"
                      ? "checked_inventory"
                      : "skipped_duplicate",
                )
              }
            >
              {result.decision === "reduce"
                ? "Reduce quantity"
                : result.decision === "check"
                  ? "I checked"
                  : "Skip purchase"}
            </button>
            {result.decision !== "check" && (
              <button onClick={onReviewInventory}>Open inventory</button>
            )}
            <button className="override-button" onClick={onAddAnyway}>
              Buy anyway
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function AiImageDropzone({
  aiMode,
  isDragging,
  onModeChange,
  onDraggingChange,
  onFile,
}: {
  aiMode: RecognitionMode;
  isDragging: boolean;
  onModeChange: (mode: RecognitionMode) => void;
  onDraggingChange: (dragging: boolean) => void;
  onFile: (file: File) => void;
}) {
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    onDraggingChange(false);
    const file = Array.from(event.dataTransfer.files).find((candidate) =>
      candidate.type.startsWith("image/"),
    );
    if (file) onFile(file);
  }

  return (
    <div className="upload-card real-upload">
      <ScanSearch aria-hidden="true" />
      <strong>AI image recognition</strong>
      <span>Drop or upload a receipt, food pile, pantry shelf, or fridge photo.</span>
      <div className="real-upload-controls">
        <label>
          Image type
          <select
            value={aiMode}
            onChange={(event) => onModeChange(event.target.value as RecognitionMode)}
          >
            <option value="receipt">receipt</option>
            <option value="photo">food or fridge photo</option>
          </select>
        </label>
        <div
          className={`dropzone ${isDragging ? "dragging" : ""}`}
          aria-label="AI image upload dropzone"
          onDragEnter={(event) => {
            event.preventDefault();
            onDraggingChange(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            onDraggingChange(true);
          }}
          onDragLeave={() => onDraggingChange(false)}
          onDrop={handleDrop}
        >
          <label>
            Upload image
            <input
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onFile(file);
                event.target.value = "";
              }}
            />
          </label>
          <p>
            Fridge photos work best when items are visible. AI may miss hidden,
            stacked, or heavily cropped food.
          </p>
        </div>
      </div>
    </div>
  );
}

function candidateToDraft(candidate: RecognitionCandidate): InventoryItemDraft {
  return {
    name: candidate.proposedName,
    category: candidate.proposedCategory ?? "other",
    quantity: candidate.proposedQuantity ?? 1,
    unit: candidate.proposedUnit ?? "item",
    storageLocation: "fridge",
    purchaseDate: candidate.proposedPurchaseDate,
    suggestedUseByDate: candidate.proposedSuggestedUseByDate,
    notes: candidate.notes,
  };
}

function getVisibleCandidates(
  mockMode: "receipt" | "photo" | undefined,
  aiCandidates: RecognitionCandidate[],
): RecognitionCandidate[] {
  if (aiCandidates.length > 0) return aiCandidates;
  if (mockMode === "receipt") return mockReceiptCandidates;
  if (mockMode === "photo") return mockPhotoCandidates;
  return [];
}

function getCandidatePanelTitle(
  mockMode: "receipt" | "photo" | undefined,
  aiCandidateCount: number,
  aiMode: RecognitionMode,
): string {
  if (aiCandidateCount > 0) {
    return aiMode === "receipt" ? "AI receipt candidates" : "AI photo candidates";
  }
  return mockMode === "receipt" ? "Receipt candidates" : "Photo candidates";
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function CandidateEditor({
  candidate,
  draft,
  rejected,
  onChange,
  onReject,
  onConfirm,
}: {
  candidate: RecognitionCandidate;
  draft: InventoryItemDraft;
  rejected: boolean;
  onChange: (patch: Partial<InventoryItemDraft>) => void;
  onReject: () => void;
  onConfirm: () => void;
}) {
  const nameConfidence = candidate.confidence.name ?? 0;
  const dateConfidence = candidate.confidence.suggestedUseByDate ?? 0;

  return (
    <article
      className={`candidate-card editable ${rejected ? "rejected" : ""}`}
      aria-label={`${candidate.proposedName} candidate`}
    >
      <div className="candidate-header">
        <div>
          <strong>{candidate.proposedName}</strong>
          <span>
            name confidence {Math.round(nameConfidence * 100)}%
            {dateConfidence < 0.7 ? " · date needs review" : ""}
          </span>
        </div>
        {candidate.rawText && <code>{candidate.rawText}</code>}
      </div>
      <div className="candidate-edit-grid">
        <label>
          Name
          <input
            value={draft.name}
            disabled={rejected}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>
        <label>
          Category
          <select
            value={draft.category}
            disabled={rejected}
            onChange={(event) =>
              onChange({ category: event.target.value as FoodCategory })
            }
          >
            {categoryOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <QuantityInput value={draft.quantity} disabled={rejected} onChange={(quantity) => onChange({ quantity })} />
        <label>
          Unit
          <select
            value={draft.unit}
            disabled={rejected}
            onChange={(event) => onChange({ unit: event.target.value as QuantityUnit })}
          >
            {unitOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label>
          Suggested use date
          <input
            type="date"
            value={draft.suggestedUseByDate ?? ""}
            disabled={rejected}
            onChange={(event) =>
              onChange({ suggestedUseByDate: event.target.value })
            }
          />
        </label>
        <label className="candidate-notes">
          Notes
          <input
            value={draft.notes ?? ""}
            disabled={rejected}
            onChange={(event) => onChange({ notes: event.target.value })}
            placeholder="500g each, 2-pack, or receipt detail"
          />
        </label>
      </div>
      <div className="action-row">
        <button
          className="primary"
          disabled={rejected || !isValidDraft(draft)}
          onClick={onConfirm}
        >
          Confirm {candidate.proposedName} candidate
        </button>
        <button disabled={rejected} onClick={onReject}>
          Reject {candidate.proposedName} candidate
        </button>
      </div>
    </article>
  );
}
