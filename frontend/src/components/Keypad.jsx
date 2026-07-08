import { useEffect, useState } from "react";
import { Delete, Check, X } from "lucide-react";

const KeyBtn = ({ label, onClick, className = "", testId }) => (
  <button
    data-testid={testId}
    onClick={onClick}
    className={`brutal-btn bg-white text-shack-espresso h-24 rounded-lg
                font-display text-4xl font-bold flex items-center justify-center ${className}`}
  >
    {label}
  </button>
);

/**
 * Large touch-first keypad for quantity entry.
 * Supports decimals (needed for lb-priced items).
 */
export const Keypad = ({ open, product, onCancel, onConfirm }) => {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (open) setValue("");
  }, [open, product?.id]);

  if (!open || !product) return null;

  const press = (k) => {
    setValue((v) => {
      if (k === "." && v.includes(".")) return v;
      if (v.length >= 6) return v;
      if (v === "0" && k !== ".") return k;
      return v + k;
    });
  };
  const back = () => setValue((v) => v.slice(0, -1));
  const clear = () => setValue("");

  const qty = parseFloat(value || "0");
  const lineTotal = (qty * product.price).toFixed(2);

  return (
    <div className="fixed inset-0 z-40 bg-shack-espresso/70 flex items-center justify-center p-4"
         data-testid="keypad-modal">
      <div className="bg-shack-cream border-4 border-shack-espresso shadow-brutal-lg rounded-lg w-full max-w-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-shack-yellow border-b-4 border-shack-espresso px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-shack-espresso/70">
              Enter Quantity
            </div>
            <div className="font-display text-2xl font-bold" data-testid="keypad-product-name">
              {product.name}
            </div>
            <div className="text-sm font-bold text-shack-espresso/70">
              ${product.price.toFixed(2)} / {product.unit}
              {product.is_market_price && (
                <span className="ml-2 px-2 py-0.5 bg-shack-red text-white text-xs rounded">MARKET</span>
              )}
              <span className="ml-2 opacity-70">· On hand: {product.qty_on_hand}</span>
            </div>
          </div>
          <button onClick={onCancel}
                  data-testid="keypad-close"
                  className="h-14 w-14 bg-white brutal-btn rounded-lg flex items-center justify-center">
            <X size={28} />
          </button>
        </div>

        {/* Display */}
        <div className="px-6 py-6 bg-white border-b-4 border-shack-espresso flex items-baseline justify-between">
          <div className="font-display text-6xl font-bold tabular-nums" data-testid="keypad-display">
            {value || "0"}
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase text-shack-espresso/60">Line Total</div>
            <div className="font-display text-4xl font-bold text-shack-red tabular-nums"
                 data-testid="keypad-line-total">
              ${lineTotal}
            </div>
          </div>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-4 gap-3 p-5 bg-shack-parchment">
          {["7","8","9"].map(n => (
            <KeyBtn key={n} label={n} onClick={() => press(n)} testId={`keypad-${n}`} />
          ))}
          <KeyBtn label={<Delete size={30} />} onClick={back} testId="keypad-backspace"
                  className="bg-shack-yellow" />

          {["4","5","6"].map(n => (
            <KeyBtn key={n} label={n} onClick={() => press(n)} testId={`keypad-${n}`} />
          ))}
          <KeyBtn label="CLR" onClick={clear} testId="keypad-clear"
                  className="bg-shack-yellow font-display text-2xl" />

          {["1","2","3"].map(n => (
            <KeyBtn key={n} label={n} onClick={() => press(n)} testId={`keypad-${n}`} />
          ))}
          <KeyBtn label="."  onClick={() => press(".")} testId="keypad-dot" className="bg-white" />

          <KeyBtn label="0"  onClick={() => press("0")} testId="keypad-0" className="col-span-2" />
          <button
            data-testid="keypad-confirm"
            onClick={() => qty > 0 && onConfirm(qty)}
            disabled={qty <= 0}
            className="brutal-btn col-span-2 h-24 rounded-lg bg-shack-red text-white
                       font-display text-3xl font-bold flex items-center justify-center gap-3"
          >
            <Check size={32} /> ADD
          </button>
        </div>
      </div>
    </div>
  );
};

export default Keypad;
