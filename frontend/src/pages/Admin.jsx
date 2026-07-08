import { useState } from "react";
import useSWR from "swr";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from "recharts";
import {
  ArrowLeft, Plus, Save, DollarSign, Package, TrendingUp, FileDown, Pencil, Trash2, Anchor
} from "lucide-react";
import {
  getProducts, getCategories, updateProduct, createProduct, deleteProduct,
  getSummary, getTrends, getTopSellers, getHourly, getPriceHistory, quickbooksCsvUrl,
} from "@/lib/api";

const fmt = (n) => `$${Number(n || 0).toFixed(2)}`;

function KpiCard({ label, value, hint, color = "bg-white", testId }) {
  return (
    <div data-testid={testId}
         className={`${color} border-2 border-shack-espresso rounded-lg shadow-brutal-sm p-4`}>
      <div className="text-xs font-bold uppercase tracking-widest opacity-70">{label}</div>
      <div className="font-display text-3xl font-bold mt-1 tabular-nums">{value}</div>
      {hint && <div className="text-xs font-bold opacity-60 mt-1">{hint}</div>}
    </div>
  );
}

function InlineEdit({ value, onSave, prefix = "", testId, className = "" }) {
  const [v, setV] = useState(String(value));
  const [editing, setEditing] = useState(false);
  const commit = async () => {
    const n = parseFloat(v);
    if (!isNaN(n)) await onSave(n);
    setEditing(false);
  };
  if (!editing) {
    return (
      <button data-testid={testId} onClick={() => { setV(String(value)); setEditing(true); }}
              className={`text-left underline decoration-dashed decoration-shack-red hover:text-shack-red ${className}`}>
        {prefix}{value}
      </button>
    );
  }
  return (
    <input autoFocus value={v} onChange={e=>setV(e.target.value)}
           onBlur={commit}
           onKeyDown={e => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(false); }}
           className={`h-9 w-24 border-2 border-shack-espresso rounded px-2 font-bold ${className}`}
           data-testid={`${testId}-input`}/>
  );
}

function ProductRow({ p, categories, onUpdate, onDelete }) {
  const set = (patch) => onUpdate(p.id, patch);
  return (
    <tr className="border-b-2 border-shack-espresso/10" data-testid={`admin-product-row-${p.id}`}>
      <td className="py-2 pr-2">
        <div className="font-bold">{p.name}</div>
        <div className="text-xs text-shack-espresso/60">{p.unit}
          {p.is_market_price && <span className="ml-2 px-1.5 py-0.5 bg-shack-red text-white text-[9px] rounded">MARKET</span>}
        </div>
      </td>
      <td className="py-2 pr-2 text-sm">
        <select value={p.category} onChange={e => set({ category: e.target.value })}
                data-testid={`admin-cat-${p.id}`}
                className="h-9 border-2 border-shack-espresso rounded px-2 bg-white font-bold">
          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
      </td>
      <td className="py-2 pr-2">
        <InlineEdit value={p.price.toFixed(2)} prefix="$"
                    testId={`admin-price-${p.id}`}
                    onSave={(n) => set({ price: n })}
                    className="font-display text-lg font-bold" />
      </td>
      <td className="py-2 pr-2">
        <InlineEdit value={Number(p.cost || 0).toFixed(2)} prefix="$"
                    testId={`admin-cost-${p.id}`}
                    onSave={(n) => set({ cost: n })} />
      </td>
      <td className="py-2 pr-2">
        <InlineEdit value={p.qty_on_hand} testId={`admin-qty-${p.id}`}
                    onSave={(n) => set({ qty_on_hand: n })} />
      </td>
      <td className="py-2 pr-2">
        <label className="inline-flex items-center gap-1 text-xs font-bold cursor-pointer">
          <input type="checkbox" checked={!!p.is_market_price}
                 data-testid={`admin-market-${p.id}`}
                 onChange={e => set({ is_market_price: e.target.checked })} />
          Market
        </label>
      </td>
      <td className="py-2">
        <button data-testid={`admin-delete-${p.id}`}
                onClick={() => onDelete(p.id)}
                className="text-shack-red p-2 border-2 border-shack-espresso rounded active:translate-y-0.5">
          <Trash2 size={16}/>
        </button>
      </td>
    </tr>
  );
}

function NewProductRow({ categories, onCreate }) {
  const [form, setForm] = useState({
    name: "", category: categories[0]?.name || "", price: "", cost: "", qty_on_hand: "", unit: "each", is_market_price: false,
  });
  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));
  const save = async () => {
    if (!form.name || !form.category) return toast.error("Name and category required");
    await onCreate({
      name: form.name,
      category: form.category,
      price: parseFloat(form.price) || 0,
      cost: parseFloat(form.cost) || 0,
      qty_on_hand: parseFloat(form.qty_on_hand) || 0,
      unit: form.unit,
      is_market_price: form.is_market_price,
    });
    setForm({ ...form, name: "", price: "", cost: "", qty_on_hand: "" });
  };
  return (
    <tr className="bg-shack-yellow/40" data-testid="admin-new-product-row">
      <td className="p-2">
        <input placeholder="Product name" value={form.name} onChange={e=>set("name",e.target.value)}
               data-testid="admin-new-name"
               className="h-9 w-full border-2 border-shack-espresso rounded px-2 bg-white font-bold"/>
      </td>
      <td className="p-2">
        <select value={form.category} onChange={e=>set("category",e.target.value)}
                data-testid="admin-new-cat"
                className="h-9 border-2 border-shack-espresso rounded px-2 bg-white font-bold w-full">
          {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>
      </td>
      <td className="p-2">
        <input placeholder="0.00" value={form.price} onChange={e=>set("price",e.target.value)}
               data-testid="admin-new-price"
               className="h-9 w-20 border-2 border-shack-espresso rounded px-2 bg-white font-bold"/>
      </td>
      <td className="p-2">
        <input placeholder="0.00" value={form.cost} onChange={e=>set("cost",e.target.value)}
               data-testid="admin-new-cost"
               className="h-9 w-20 border-2 border-shack-espresso rounded px-2 bg-white font-bold"/>
      </td>
      <td className="p-2">
        <input placeholder="0" value={form.qty_on_hand} onChange={e=>set("qty_on_hand",e.target.value)}
               data-testid="admin-new-qty"
               className="h-9 w-16 border-2 border-shack-espresso rounded px-2 bg-white font-bold"/>
      </td>
      <td className="p-2">
        <select value={form.unit} onChange={e=>set("unit",e.target.value)}
                data-testid="admin-new-unit"
                className="h-9 border-2 border-shack-espresso rounded px-2 bg-white font-bold">
          {["each","lb","dozen","half-dozen","pint","quart"].map(u => <option key={u}>{u}</option>)}
        </select>
      </td>
      <td className="p-2">
        <button data-testid="admin-new-save"
                onClick={save}
                className="brutal-btn h-9 px-3 bg-shack-red text-white rounded font-bold flex items-center gap-1">
          <Save size={14}/> ADD
        </button>
      </td>
    </tr>
  );
}

export default function Admin() {
  const nav = useNavigate();
  const [tab, setTab] = useState("dashboard");
  const { data: products = [], mutate: refetchProducts } = useSWR("admin-products", getProducts);
  const { data: categories = [] } = useSWR("admin-categories", getCategories);
  const { data: summary } = useSWR("admin-summary", getSummary, { refreshInterval: 10000 });
  const { data: trends = [] } = useSWR("admin-trends", () => getTrends(14), { refreshInterval: 15000 });
  const { data: top = [] } = useSWR("admin-top", () => getTopSellers(6));
  const { data: hourly = [] } = useSWR("admin-hourly", getHourly);
  const { data: history = [] } = useSWR("admin-history", getPriceHistory);

  const onUpdateProduct = async (id, patch) => {
    try {
      await updateProduct(id, patch);
      toast.success("Saved");
      refetchProducts();
    } catch (e) { toast.error(e.message); }
  };
  const onCreate = async (payload) => {
    try {
      await createProduct(payload);
      toast.success("Product created");
      refetchProducts();
    } catch (e) { toast.error(e.message); }
  };
  const onDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    await deleteProduct(id);
    toast.success("Deleted");
    refetchProducts();
  };

  return (
    <div className="min-h-screen bg-shack-parchment">
      <div className="bg-shack-red text-white border-b-4 border-shack-espresso">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button data-testid="admin-back" onClick={() => nav("/")}
                    className="brutal-btn h-12 w-12 bg-white text-shack-espresso rounded-md flex items-center justify-center">
              <ArrowLeft size={22}/>
            </button>
            <div className="h-11 w-11 bg-shack-yellow border-2 border-shack-espresso rounded-md flex items-center justify-center">
              <Anchor size={22} className="text-shack-espresso" strokeWidth={2.5}/>
            </div>
            <div>
              <div className="font-display text-2xl font-bold">SETTINGS & INVENTORY</div>
              <div className="text-[10px] font-bold tracking-[0.3em] text-white/70">MANAGER STATION · KPIs · PRICING</div>
            </div>
          </div>
          <a href={quickbooksCsvUrl(30)}
             data-testid="admin-quickbooks-csv"
             className="brutal-btn bg-shack-yellow text-shack-espresso px-4 h-11 rounded-md font-bold flex items-center gap-2">
            <FileDown size={16}/> QUICKBOOKS CSV (30d)
          </a>
        </div>
        <div className="max-w-7xl mx-auto px-6 pb-2 flex gap-2">
          {[
            {k:"dashboard", l:"Dashboard", icon: TrendingUp},
            {k:"inventory", l:"Inventory & Pricing", icon: Package},
            {k:"pricing", l:"Price History", icon: DollarSign},
          ].map(({k,l,icon:Icon}) => (
            <button key={k}
                    data-testid={`admin-tab-${k}`}
                    onClick={()=>setTab(k)}
                    className={`brutal-btn px-4 h-10 rounded-md font-bold text-sm uppercase flex items-center gap-2
                                ${tab===k? "bg-shack-yellow text-shack-espresso" : "bg-white text-shack-espresso"}`}>
              <Icon size={16}/> {l}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {tab === "dashboard" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <KpiCard testId="kpi-today-rev" label="Today Revenue" value={fmt(summary?.today_revenue)}
                       hint={`${summary?.today_orders || 0} orders`}
                       color="bg-shack-yellow"/>
              <KpiCard testId="kpi-today-cogs" label="Today COGS" value={fmt(summary?.today_cogs)}
                       hint={`Margin ${summary?.today_revenue ? Math.round((1 - (summary.today_cogs / summary.today_revenue)) * 100) : 0}%`}
                       color="bg-white"/>
              <KpiCard testId="kpi-avg-ticket" label="Avg Ticket" value={fmt(summary?.avg_ticket)}
                       hint="Today"
                       color="bg-white"/>
              <KpiCard testId="kpi-active" label="Active Tickets" value={summary?.active_tickets || 0}
                       hint="On the board"
                       color="bg-shack-navy text-white"/>
            </div>

            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-12 lg:col-span-8 bg-white border-2 border-shack-espresso rounded-lg shadow-brutal-sm p-4">
                <div className="font-display text-lg font-bold mb-2">REVENUE — LAST 14 DAYS</div>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#57534E33" />
                    <XAxis dataKey="date" tick={{ fill: "#1C1917", fontSize: 11, fontWeight: 700 }} />
                    <YAxis tick={{ fill: "#1C1917", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#FFFBEB", border: "2px solid #1C1917", borderRadius: 6, fontWeight: 700 }} />
                    <Line type="monotone" dataKey="revenue" stroke="#DC2626" strokeWidth={3} dot={{ r: 3, fill: "#1C1917" }} />
                    <Line type="monotone" dataKey="orders" stroke="#1E3A8A" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="col-span-12 lg:col-span-4 bg-white border-2 border-shack-espresso rounded-lg shadow-brutal-sm p-4">
                <div className="font-display text-lg font-bold mb-2">TOP SELLERS</div>
                <ul className="space-y-2" data-testid="admin-top-sellers">
                  {top.length === 0 && <li className="text-shack-espresso/50 font-bold">No sales yet.</li>}
                  {top.map((t, i) => (
                    <li key={t.product_id} className="flex items-center justify-between bg-shack-cream border-2 border-shack-espresso rounded-md px-3 py-2">
                      <div className="flex items-center gap-3">
                        <div className="font-display text-lg font-bold w-6">#{i+1}</div>
                        <div>
                          <div className="font-bold">{t.name}</div>
                          <div className="text-xs opacity-60">{t.quantity} sold</div>
                        </div>
                      </div>
                      <div className="font-display font-bold tabular-nums">{fmt(t.revenue)}</div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="col-span-12 bg-white border-2 border-shack-espresso rounded-lg shadow-brutal-sm p-4">
                <div className="font-display text-lg font-bold mb-2">ORDERS BY HOUR (30d)</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={hourly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#57534E33" />
                    <XAxis dataKey="hour" tick={{ fill: "#1C1917", fontSize: 11, fontWeight: 700 }} />
                    <YAxis tick={{ fill: "#1C1917", fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "#FFFBEB", border: "2px solid #1C1917", borderRadius: 6, fontWeight: 700 }} />
                    <Legend />
                    <Bar dataKey="orders" fill="#FACC15" stroke="#1C1917" strokeWidth={2}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {tab === "inventory" && (
          <div className="bg-white border-2 border-shack-espresso rounded-lg shadow-brutal-sm overflow-hidden">
            <div className="px-4 py-3 bg-shack-espresso text-shack-yellow flex justify-between items-center">
              <div className="font-display text-lg font-bold">INVENTORY & PRICING</div>
              <div className="text-xs">{products.length} products · edit any cell inline</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-shack-parchment border-b-2 border-shack-espresso text-xs uppercase tracking-widest">
                  <tr>
                    <th className="p-2">Product</th>
                    <th className="p-2">Category</th>
                    <th className="p-2">Price</th>
                    <th className="p-2">Cost</th>
                    <th className="p-2">Qty</th>
                    <th className="p-2">Market</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  <NewProductRow categories={categories} onCreate={onCreate} />
                  {products.map(p => (
                    <ProductRow key={p.id} p={p} categories={categories}
                                onUpdate={onUpdateProduct} onDelete={onDelete} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "pricing" && (
          <div className="bg-white border-2 border-shack-espresso rounded-lg shadow-brutal-sm overflow-hidden">
            <div className="px-4 py-3 bg-shack-espresso text-shack-yellow font-display text-lg font-bold">
              MARKET PRICE HISTORY
            </div>
            <div className="p-4">
              {history.length === 0 && <div className="text-shack-espresso/60 font-bold">No price changes yet. Update a price in Inventory to see it here.</div>}
              <ul className="space-y-2">
                {history.map(h => (
                  <li key={h.id} data-testid={`history-${h.id}`}
                      className="flex justify-between items-center bg-shack-cream border-2 border-shack-espresso rounded-md px-3 py-2">
                    <div>
                      <div className="font-bold">{h.product_name}</div>
                      <div className="text-xs opacity-60">{new Date(h.changed_at).toLocaleString()}</div>
                    </div>
                    <div className="font-display text-lg font-bold tabular-nums">
                      <span className="line-through opacity-50 mr-2">{fmt(h.old_price)}</span>
                      <span className={h.new_price > h.old_price ? "text-shack-red" : "text-green-700"}>{fmt(h.new_price)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
