import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import { toast } from "sonner";
import { Trash2, Plus, Minus, CreditCard, Printer, ArrowLeft, Anchor, X } from "lucide-react";
import { getProducts, getCategories, createOrder, chargePayment } from "@/lib/api";
import Keypad from "@/components/Keypad";
import Receipt from "@/components/Receipt";
import SettingsFAB from "@/components/SettingsFAB";

const fmt = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function POS() {
  const nav = useNavigate();
  const { data: products = [], mutate: refetchProducts } =
    useSWR("products", getProducts, { refreshInterval: 5000 });
  const { data: categories = [] } = useSWR("categories", getCategories);

  const [activeCat, setActiveCat] = useState("All");
  const [cart, setCart] = useState([]); // {product, qty}
  const [keypad, setKeypad] = useState({ open: false, product: null });
  const [paying, setPaying] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);

  const catList = useMemo(
    () => ["All", ...categories.map((c) => c.name)],
    [categories]
  );

  const filtered = useMemo(() => {
    const list = activeCat === "All"
      ? products
      : products.filter((p) => p.category === activeCat);
    return list.filter((p) => p.is_available !== false);
  }, [products, activeCat]);

  const subtotal = cart.reduce((s, r) => s + r.product.price * r.qty, 0);
  const tax = subtotal * 0.06;
  const total = subtotal + tax;

  const addToCart = (product, qty) => {
    setCart((prev) => {
      const idx = prev.findIndex((r) => r.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [...prev, { product, qty }];
    });
    setKeypad({ open: false, product: null });
    toast.success(`Added ${qty} × ${product.name}`);
  };

  const removeLine = (id) =>
    setCart((prev) => prev.filter((r) => r.product.id !== id));

  const bumpLine = (id, delta) =>
    setCart((prev) => prev
      .map((r) => (r.product.id === id ? { ...r, qty: Math.max(0, r.qty + delta) } : r))
      .filter((r) => r.qty > 0)
    );

  const clearCart = () => setCart([]);

  const takePayment = async (method) => {
    if (cart.length === 0) return;
    setPaying(true);
    try {
      const order = await createOrder({
        items: cart.map((r) => ({ product_id: r.product.id, quantity: r.qty })),
        order_type: "pos",
      });
      const payRes = await chargePayment(order.id, method);
      const finalized = { ...order, status: "paid", payment_status: "paid",
                          payment_method: method, payment_txn_id: payRes.transaction_id };
      setLastOrder(finalized);
      setCart([]);
      refetchProducts();
      toast.success(`Order #${order.order_number} paid · ${payRes.transaction_id}`);
    } catch (e) {
      toast.error("Payment failed: " + (e?.response?.data?.detail || e.message));
    } finally {
      setPaying(false);
    }
  };

  const printAndClose = () => {
    window.print();
    setTimeout(() => setLastOrder(null), 300);
  };

  return (
    <div className="min-h-screen bg-shack-parchment relative">
      {/* Header */}
      <div className="bg-shack-yellow border-b-4 border-shack-espresso">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button data-testid="pos-back"
                    onClick={() => nav("/")}
                    className="brutal-btn h-12 w-12 bg-white rounded-md flex items-center justify-center">
              <ArrowLeft size={22} />
            </button>
            <div className="h-11 w-11 bg-shack-red border-2 border-shack-espresso rounded-md flex items-center justify-center">
              <Anchor size={22} className="text-white" strokeWidth={2.5}/>
            </div>
            <div>
              <div className="font-display text-xl font-bold leading-none">POS TERMINAL</div>
              <div className="text-[10px] font-bold tracking-[0.25em] text-shack-espresso/60">FRONT COUNTER</div>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            {catList.map((c) => (
              <button
                key={c}
                data-testid={`pos-cat-${c.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setActiveCat(c)}
                className={`brutal-btn px-4 h-11 rounded-md font-bold text-sm uppercase
                            ${activeCat === c ? "bg-shack-red text-white" : "bg-white"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main split */}
      <div className="grid grid-cols-12 gap-4 p-4" style={{ height: "calc(100vh - 68px)" }}>
        {/* Product grid */}
        <div className="col-span-12 lg:col-span-8 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map((p) => (
              <button
                key={p.id}
                data-testid={`pos-product-${p.id}`}
                onClick={() => setKeypad({ open: true, product: p })}
                className="brutal-btn bg-white rounded-lg overflow-hidden text-left flex flex-col min-h-[200px]"
              >
                <div className="relative h-24 bg-shack-parchment border-b-2 border-shack-espresso overflow-hidden">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-display text-shack-espresso/40 text-lg">
                      {p.name.split(" ").map(w=>w[0]).join("").slice(0,3)}
                    </div>
                  )}
                  {p.is_market_price && (
                    <div className="absolute top-2 left-2 bg-shack-red text-white text-[10px] font-bold px-2 py-0.5 rounded border border-shack-espresso">
                      MARKET
                    </div>
                  )}
                  <div className="absolute top-2 right-2 bg-shack-yellow text-shack-espresso text-[10px] font-bold px-2 py-0.5 rounded border border-shack-espresso"
                       data-testid={`pos-qty-${p.id}`}>
                    On hand: {p.qty_on_hand}
                  </div>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div className="font-display font-bold text-base leading-tight line-clamp-2">
                    {p.name}
                  </div>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="font-display text-2xl font-bold tabular-nums" data-testid={`pos-price-${p.id}`}>
                      {fmt(p.price)}
                    </span>
                    <span className="text-[10px] font-bold text-shack-espresso/60 uppercase">/{p.unit}</span>
                  </div>
                </div>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full font-bold text-shack-espresso/60 py-16 text-center">
                No products in this category.
              </div>
            )}
          </div>
        </div>

        {/* Cart */}
        <div className="col-span-12 lg:col-span-4 bg-white border-2 border-shack-espresso rounded-lg shadow-brutal flex flex-col overflow-hidden">
          <div className="bg-shack-espresso text-shack-yellow px-4 py-3 flex items-center justify-between">
            <div className="font-display text-lg font-bold tracking-wide">CURRENT ORDER</div>
            <button data-testid="pos-clear-cart"
                    onClick={clearCart}
                    disabled={cart.length === 0}
                    className="text-xs font-bold px-2 py-1 border-2 border-shack-yellow rounded hover:bg-shack-yellow hover:text-shack-espresso disabled:opacity-40">
              CLEAR
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2" data-testid="pos-cart">
            {cart.length === 0 && (
              <div className="text-center text-shack-espresso/50 font-bold py-12">
                Tap a product to begin.
              </div>
            )}
            {cart.map((r) => (
              <div key={r.product.id}
                   data-testid={`cart-line-${r.product.id}`}
                   className="border-2 border-shack-espresso rounded-md p-2 bg-shack-cream">
                <div className="flex justify-between items-start gap-2">
                  <div className="font-bold text-sm leading-tight flex-1">{r.product.name}</div>
                  <button data-testid={`cart-remove-${r.product.id}`} onClick={() => removeLine(r.product.id)}
                          className="text-shack-red">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-2">
                    <button onClick={() => bumpLine(r.product.id, -1)}
                            className="h-9 w-9 border-2 border-shack-espresso rounded bg-white flex items-center justify-center active:translate-y-0.5">
                      <Minus size={16} />
                    </button>
                    <span className="font-display font-bold text-lg w-10 text-center tabular-nums">{r.qty}</span>
                    <button onClick={() => bumpLine(r.product.id, 1)}
                            className="h-9 w-9 border-2 border-shack-espresso rounded bg-shack-yellow flex items-center justify-center active:translate-y-0.5">
                      <Plus size={16} />
                    </button>
                  </div>
                  <div className="font-display font-bold tabular-nums" data-testid={`cart-line-total-${r.product.id}`}>
                    {fmt(r.product.price * r.qty)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t-4 border-shack-espresso p-3 bg-shack-parchment">
            <div className="flex justify-between text-sm font-bold"><span>Subtotal</span><span data-testid="pos-subtotal">{fmt(subtotal)}</span></div>
            <div className="flex justify-between text-sm font-bold"><span>Tax (6%)</span><span data-testid="pos-tax">{fmt(tax)}</span></div>
            <div className="flex justify-between font-display text-3xl font-bold border-t-2 border-shack-espresso mt-2 pt-2">
              <span>TOTAL</span><span data-testid="pos-total">{fmt(total)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                data-testid="pos-pay-cash"
                onClick={() => takePayment("cash")}
                disabled={cart.length === 0 || paying}
                className="brutal-btn bg-white rounded-md h-14 font-display text-lg font-bold flex items-center justify-center gap-2">
                CASH
              </button>
              <button
                data-testid="pos-pay-card"
                onClick={() => takePayment("card")}
                disabled={cart.length === 0 || paying}
                className="brutal-btn bg-shack-red text-white rounded-md h-14 font-display text-lg font-bold flex items-center justify-center gap-2">
                <CreditCard size={20}/> CARD
              </button>
            </div>
          </div>
        </div>
      </div>

      <Keypad open={keypad.open}
              product={keypad.product}
              onCancel={() => setKeypad({ open: false, product: null })}
              onConfirm={(qty) => addToCart(keypad.product, qty)} />

      {/* Post-payment Receipt modal */}
      {lastOrder && (
        <div className="fixed inset-0 z-40 bg-shack-espresso/70 flex items-center justify-center p-4"
             data-testid="receipt-modal">
          <div className="bg-shack-cream border-4 border-shack-espresso shadow-brutal-lg rounded-lg w-full max-w-md">
            <div className="bg-shack-yellow border-b-4 border-shack-espresso px-4 py-3 flex justify-between items-center">
              <div className="font-display font-bold text-xl">ORDER #{lastOrder.order_number} PAID</div>
              <button data-testid="receipt-close"
                      onClick={() => setLastOrder(null)}
                      className="brutal-btn h-10 w-10 bg-white rounded-md flex items-center justify-center">
                <X size={20} />
              </button>
            </div>
            <div className="p-4">
              <Receipt order={lastOrder} />
              <div className="grid grid-cols-2 gap-2 mt-4">
                <button data-testid="receipt-new-order"
                        onClick={() => setLastOrder(null)}
                        className="brutal-btn h-14 rounded-md bg-white font-bold">
                  NEW ORDER
                </button>
                <button data-testid="receipt-print"
                        onClick={printAndClose}
                        className="brutal-btn h-14 rounded-md bg-shack-red text-white font-bold flex items-center justify-center gap-2">
                  <Printer size={20}/> PRINT
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <SettingsFAB testId="pos-settings-fab" />
    </div>
  );
}
