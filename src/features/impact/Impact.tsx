import { Heart, IceCreamBowl, Leaf, PawPrint, ShoppingBasket, Trash2 } from "lucide-react";
import { estimatedGrams } from "../../lib/impact/impact";
import type { ImpactMetrics, PetState } from "../../types/domain";

type ImpactProps = {
  impact: ImpactMetrics;
  pet: PetState;
};

export function Impact({ impact, pet }: ImpactProps) {
  return (
    <section className="impact-view">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Impact</span>
          <h1>Waste prevented</h1>
        </div>
      </div>
      <section className="impact-story" aria-label="Waste prevention story">
        <div>
          <span className="eyebrow">What changed</span>
          <strong>
            {impact.duplicatePurchaseAvoidedCount} duplicate{" "}
            {impact.duplicatePurchaseAvoidedCount === 1 ? "purchase" : "purchases"} avoided
          </strong>
          <p>Skipping a duplicate or buying less counts here. Checking your pantry builds trust.</p>
        </div>
        <div>
          <span className="eyebrow">Food rescued</span>
          <strong>
            {impact.savedItemCount} {impact.savedItemCount === 1 ? "item" : "items"} diverted
          </strong>
          <p>Each item counts once, even if you froze it first or used it over several meals.</p>
        </div>
        <div>
          <span className="eyebrow">Overrides</span>
          <strong>
            {impact.buyAnywayCount} buy-anyway {impact.buyAnywayCount === 1 ? "choice" : "choices"}
          </strong>
          <p>Overrides are allowed, but tracked so the pet can react to repeated overbuying.</p>
        </div>
      </section>
      <div className="impact-grid">
        <ImpactCard icon={<Leaf />} label="Used in full or in part" value={impact.usedItemCount} />
        <ImpactCard icon={<Trash2 />} label="Items discarded" value={impact.discardedItemCount} />
        <ImpactCard
          icon={<ShoppingBasket />}
          label="Shopping decisions logged"
          value={impact.shoppingCheckCount}
        />
        <ImpactCard icon={<IceCreamBowl />} label="Items ever frozen" value={impact.frozenItemCount} />
        <ImpactCard icon={<Heart />} label="Shared instead of wasted" value={impact.sharedItemCount} />
        <ImpactCard icon={<PawPrint />} label="Streak days" value={impact.streakDays} />
      </div>
      <p className="privacy-note">
        Estimated waste avoided: {impact.estimatedSavedWeightGrams ?? 0}g. This rough estimate
        uses {estimatedGrams.usedOrShared}g per item used or shared, {estimatedGrams.frozen}g per
        item still frozen, and {estimatedGrams.avoidedPurchase}g per skipped or reduced purchase.
        Actual amounts vary.
      </p>
      <p className="privacy-note">
        Dates and suggestions are planning aids. Check smell, appearance, packaging, storage conditions, and local food safety guidance before eating.
      </p>
      <div className={`pet-summary ${pet.visualState}`}>
        Pet is {pet.visualState}. Health {pet.health}, mood {pet.mood}, energy {pet.energy}.
      </div>
    </section>
  );
}

function ImpactCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <article className="impact-card">
      {icon}
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}
