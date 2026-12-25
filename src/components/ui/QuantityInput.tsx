import { useId } from "react";
import { isPositiveQuantity } from "../../lib/storage/inventoryUsage";

type QuantityInputProps = {
  value: number | undefined;
  disabled?: boolean;
  onChange: (quantity: number) => void;
};

export function QuantityInput({ value, onChange, disabled }: QuantityInputProps) {
  const id = useId();
  const invalid = !disabled && !isPositiveQuantity(value);
  return (
    <div>
      <label>
        Quantity
        <input
          type="number"
          min="0"
          step="any"
          required
          disabled={disabled}
          value={Number.isFinite(value) ? value : ""}
          aria-invalid={invalid}
          aria-describedby={invalid ? id : undefined}
          onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        />
      </label>
      {invalid && <small id={id}>Enter a quantity greater than zero.</small>}
    </div>
  );
}
