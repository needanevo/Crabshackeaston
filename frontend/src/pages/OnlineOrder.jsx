import { useMemo, useState } from "react";
import useSWR from "swr";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ShoppingCart, Plus, Minus, Trash2, Anchor, ArrowLeft, Send } from "lucide-react";
import { getProducts, createOrder, chargePayment } from "@/lib/api";

const fmt = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function OnlineOrder() {
  const nav = useNavigate();
  const { data: products = [] } = useSWR("products-online", getProducts, { refreshInterval: 10000 });
  const [cart, setCart] = useState([]); // {id, qty}
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(null);

  const byId = useMemo(() => Object.fromEntries(products.map(p => [p.id, p])), [products]);

  const grouped = useMemo(() => {
    const g = {};
    products.filter(p => p.is_available !== false).forEach(p => {
      (g[p.category] = g[p.category] || []).push(p);
    });
    return g;
  }, [products]);

  const bump = (id, delta) => {
    setCart(prev => {
      const row = prev.find(r => r.id === id);
      if (!row && delta > 0) return [...prev, { id, qty: delta }];
      return prev
        .map(r => r.id === id ? { ...r, qty: r.qty + delta } : r)
        .filter(r => r.qty > 0);
    });
  };
  const remove = (id) => setCart(prev => prev.filter(r => r.id !== id));

  const subtotal = cart.reduce((s, r) => s + (byId[r.id]?.price || 0) * r.qty, 0);
  const tax = subtotal * 0.06;
  const total = subtotal + tax;

  const submit = async () => {
    if (cart.length === 0) return;
    if (!name.trim()) { toast.error("Please enter your name."); return; }
    setSubmitting(true);
    try {
      const order = await createOrder({
        customer_name: name,
        customer_phone: phone,
        order_type: "online",
        items: cart.map(r => ({ product_id: r.id, quantity: r.qty })),
      });
      // For MVP online is "pay on pickup" — stub-mark paid so it enters the kitchen board.
      await chargePayment(order.id, "external");
      setPlaced(order);
      setCart([]);
      toast.success(`Order #${order.order_number} placed!`);
    } catch (e) {
      toast.error("Order failed: " + (e?.response?.data?.detail || e.message));
    } finally {
      setSubmitting(false);
    }
  };

  if (placed) {
    return (
      <div className="min-h-screen bg-shack-parchment">
        <div className="bg-shack-yellow border-b-4 border-shack-espresso px-6 py-4 flex items-center gap-4">
          <div className="h-12 w-12 bg-shack-red border-2 border-shack-espresso rounded-md flex items-center justify-center">
            <Anchor size={24} className="text-white" />
          </div>
          <div className="font-display text-2xl font-bold">The Crab Shack of Easton</div>
        </div>
        <div className="max-w-lg mx-auto py-16 px-6 text-center">
          <div className="text-xs font-bold tracking-[0.3em] text-shack-red">ORDER CONFIRMED</div>
          <div className="font-display font-bold text-6xl mt-2" data-testid="order-confirmation-number">
            #{placed.order_number}
          </div>
          <div className="mt-4 font-bold">Thanks, {placed.customer_name} &mdash; we&rsquo;re on it.</div>
          <p className="mt-6 text-shack-espresso/70">
            Your order has been sent to the kitchen. Watch the pickup screen or listen for your number.
            Total: <span className="font-display font-bold">{fmt(placed.total)}</span>
          </p>
          <button data-testid="order-again"
                  onClick={() => setPlaced(null)}
                  className="brutal-btn mt-8 bg-shack-red text-white px-6 h-14 rounded-md font-display text-lg font-bold">
            ORDER AGAIN
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-shack-parchment">
      {/* Header */}
      <div className="bg-shack-yellow border-b-4 border-shack-espresso">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button data-testid="online-back" onClick={() => nav("/")}
                    className="brutal-btn h-12 w-12 bg-white rounded-md flex items-center justify-center">
              <ArrowLeft size={22}/>
            </button>
            <div className="h-12 w-12 bg-shack-red border-2 border-shack-espresso rounded-md flex items-center justify-center">
              <Anchor size={26} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
              <div className="font-display text-2xl font-bold">ORDER ONLINE</div>
              <div className="text-xs font-bold tracking-[0.3em] text-shack-espresso/60">Pick up at 9639 Ocean Gateway</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-12 gap-6 p-6">
        {/* Menu */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} data-testid={`online-cat-${cat.toLowerCase().replace(/\s+/g,'-')}`}>
              <div className="flex items-baseline justify-between mb-3">
                <div className="font-display text-2xl font-bold">{cat}</div>
                <div className="h-1 flex-1 mx-4 border-t-2 border-dashed border-shack-espresso/30" />
                <div className="text-xs font-bold text-shack-espresso/60">{items.length} items</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items.map(p => {
                  const row = cart.find(r => r.id === p.id);
                  const qty = row?.qty || 0;
                  return (
                    <div key={p.id}
                         data-testid={`online-product-${p.id}`}
                         className="bg-white border-2 border-shack-espresso rounded-lg shadow-brutal-sm flex overflow-hidden">
                      <div className="w-24 bg-shack-parchment border-r-2 border-shack-espresso flex-shrink-0">
                        {p.image_url ? (
                          <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-display font-bold text-shack-espresso/30">
                            {p.name.split(" ").slice(0,2).map(w=>w[0]).join("")}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 p-3 flex flex-col justify-between">
                        <div>
                          <div className="font-bold leading-tight">{p.name}</div>
                          <div className="text-xs text-shack-espresso/60">/{p.unit}
                            {p.is_market_price && <span className="ml-2 px-1.5 py-0.5 bg-shack-red text-white rounded text-[9px]">MARKET</span>}
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="font-display text-xl font-bold tabular-nums">{fmt(p.price)}</div>
                          {qty === 0 ? (
                            <button data-testid={`online-add-${p.id}`}
                                    onClick={() => bump(p.id, 1)}
                                    className="brutal-btn h-10 px-3 bg-shack-yellow rounded-md text-sm font-bold flex items-center gap-1">
                              <Plus size={16}/> ADD
                            </button>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button data-testid={`online-minus-${p.id}`} onClick={() => bump(p.id, -1)}
                                      className="h-9 w-9 border-2 border-shack-espresso rounded bg-white active:translate-y-0.5">
                                <Minus size={14} className="mx-auto"/>
                              </button>
                              <span className="w-8 text-center font-bold tabular-nums" data-testid={`online-qty-${p.id}`}>{qty}</span>
                              <button data-testid={`online-plus-${p.id}`} onClick={() => bump(p.id, 1)}
                                      className="h-9 w-9 border-2 border-shack-espresso rounded bg-shack-yellow active:translate-y-0.5">
                                <Plus size={14} className="mx-auto"/>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Cart */}
        <div className="col-span-12 lg:col-span-4">
          <div className="sticky top-6 bg-white border-2 border-shack-espresso rounded-lg shadow-brutal overflow-hidden">
            <div className="bg-shack-espresso text-shack-yellow px-4 py-3 flex justify-between items-center">
              <div className="font-display text-lg font-bold flex items-center gap-2"><ShoppingCart size={18}/> YOUR ORDER</div>
              <div className="text-xs">{cart.reduce((s,r)=>s+r.qty,0)} items</div>
            </div>
            <div className="p-4 space-y-2 max-h-72 overflow-y-auto">
              {cart.length === 0 && <div className="text-shack-espresso/50 font-bold text-center py-6">Nothing here yet.</div>}
              {cart.map(r => {
                const p = byId[r.id];
                if (!p) return null;
                return (
                  <div key={r.id} className="flex justify-between text-sm items-center">
                    <div className="flex-1"><span className="font-bold">{r.qty}×</span> {p.name}</div>
                    <div className="tabular-nums font-bold">{fmt(p.price * r.qty)}</div>
                    <button onClick={() => remove(r.id)} className="ml-2 text-shack-red" data-testid={`online-remove-${r.id}`}>
                      <Trash2 size={14}/>
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="border-t-4 border-shack-espresso p-4 bg-shack-parchment space-y-2">
              <div className="flex justify-between text-sm font-bold"><span>Subtotal</span><span data-testid="online-subtotal">{fmt(subtotal)}</span></div>
              <div className="flex justify-between text-sm font-bold"><span>Tax</span><span>{fmt(tax)}</span></div>
              <div className="flex justify-between font-display text-2xl font-bold border-t-2 border-shack-espresso pt-1"><span>TOTAL</span><span data-testid="online-total">{fmt(total)}</span></div>
              <input data-testid="online-name" value={name} onChange={e=>setName(e.target.value)}
                     placeholder="Your name"
                     className="mt-2 w-full h-11 rounded-md border-2 border-shack-espresso px-3 bg-white font-bold" />
              <input data-testid="online-phone" value={phone} onChange={e=>setPhone(e.target.value)}
                     placeholder="Phone (optional)"
                     className="w-full h-11 rounded-md border-2 border-shack-espresso px-3 bg-white font-bold" />
              <button data-testid="online-place-order"
                      onClick={submit}
                      disabled={submitting || cart.length === 0}
                      className="brutal-btn w-full h-14 rounded-md bg-shack-red text-white font-display text-lg font-bold flex items-center justify-center gap-2">
                <Send size={20}/> {submitting ? "PLACING…" : "PLACE ORDER"}
              </button>
              <div className="text-[10px] font-bold text-shack-espresso/60 text-center">
                Pay when you pick up. We&rsquo;ll call if we need to sub.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
