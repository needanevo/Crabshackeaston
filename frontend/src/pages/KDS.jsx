import useSWR from "swr";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ChefHat, Clock, CheckCircle2, Utensils } from "lucide-react";
import { getActiveOrders, updateOrderStatus } from "@/lib/api";
import SettingsFAB from "@/components/SettingsFAB";

const STATUS_FLOW = { paid: "preparing", preparing: "ready", ready: "completed" };
const NEXT_LABEL = { paid: "START", preparing: "MARK READY", ready: "COMPLETE" };
const COL_META = {
  paid:      { title: "INCOMING",    icon: Clock,        color: "bg-shack-yellow" },
  preparing: { title: "IN PROGRESS", icon: Utensils,     color: "bg-shack-red text-white" },
  ready:     { title: "READY",       icon: CheckCircle2, color: "bg-shack-navy text-white" },
};

const timeSince = (iso) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m/60)}h ${m%60}m`;
};

function Ticket({ order, onAdvance }) {
  const status = order.status;
  const meta = COL_META[status];
  return (
    <div data-testid={`kds-ticket-${order.id}`}
         className="animate-ticket-in bg-shack-cream border-2 border-shack-espresso shadow-brutal rounded-lg overflow-hidden">
      <div className={`${meta.color} border-b-2 border-shack-espresso px-3 py-2 flex justify-between items-center`}>
        <div className="font-display text-2xl font-bold">#{order.order_number}</div>
        <div className="text-xs font-bold tracking-widest">{timeSince(order.created_at).toUpperCase()}</div>
      </div>
      <div className="p-3">
        {order.customer_name && (
          <div className="text-xs font-bold text-shack-espresso/70 mb-1">CUST: {order.customer_name}</div>
        )}
        <ul className="space-y-1 mb-3">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between text-sm">
              <span className="font-bold">{it.quantity}×</span>
              <span className="flex-1 mx-2">{it.name}</span>
            </li>
          ))}
        </ul>
        {order.notes && (
          <div className="text-xs bg-shack-yellow border border-shack-espresso rounded px-2 py-1 mb-2 font-bold">
            NOTE: {order.notes}
          </div>
        )}
        <button
          data-testid={`kds-advance-${order.id}`}
          onClick={() => onAdvance(order)}
          className={`brutal-btn w-full h-14 rounded-md font-display text-lg font-bold
                      ${status === "ready" ? "bg-shack-red text-white" : "bg-shack-yellow"}`}
        >
          {NEXT_LABEL[status]}
        </button>
      </div>
    </div>
  );
}

export default function KDS() {
  const nav = useNavigate();
  const { data: orders = [], mutate } = useSWR("active-orders", getActiveOrders, { refreshInterval: 2000 });

  const groups = { paid: [], preparing: [], ready: [] };
  orders.forEach((o) => { if (groups[o.status]) groups[o.status].push(o); });

  const advance = async (order) => {
    const next = STATUS_FLOW[order.status];
    if (!next) return;
    try {
      await updateOrderStatus(order.id, next);
      toast.success(`#${order.order_number} → ${next.toUpperCase()}`);
      mutate();
    } catch (e) {
      toast.error("Failed to update: " + e.message);
    }
  };

  return (
    <div className="min-h-screen bg-shack-navy text-white relative">
      <div className="bg-shack-espresso border-b-4 border-shack-yellow">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button data-testid="kds-back"
                    onClick={() => nav("/")}
                    className="brutal-btn h-12 w-12 bg-shack-yellow text-shack-espresso rounded-md flex items-center justify-center">
              <ArrowLeft size={22} />
            </button>
            <div className="h-11 w-11 bg-shack-red border-2 border-shack-yellow rounded-md flex items-center justify-center">
              <ChefHat size={22} strokeWidth={2.5} />
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-shack-yellow">KITCHEN BOARD</div>
              <div className="text-[10px] font-bold tracking-[0.3em] text-shack-yellow/60">BACK OF HOUSE · LIVE</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-shack-yellow text-2xl font-display font-bold tabular-nums" data-testid="kds-active-count">
              {orders.length} <span className="text-xs uppercase tracking-widest">Active</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4" style={{ minHeight: "calc(100vh - 68px)" }}>
        {(["paid","preparing","ready"]).map((key) => {
          const meta = COL_META[key];
          const Icon = meta.icon;
          return (
            <div key={key} className="bg-shack-navyDark border-2 border-shack-yellow rounded-lg flex flex-col overflow-hidden"
                 data-testid={`kds-col-${key}`}>
              <div className={`${meta.color} border-b-2 border-shack-espresso px-4 py-3 flex justify-between items-center`}>
                <div className="flex items-center gap-2">
                  <Icon size={20} />
                  <div className="font-display text-xl font-bold">{meta.title}</div>
                </div>
                <div className="font-display text-2xl font-bold tabular-nums">{groups[key].length}</div>
              </div>
              <div className="p-3 flex-1 overflow-y-auto space-y-3">
                {groups[key].length === 0 && (
                  <div className="text-center text-shack-yellow/50 font-bold py-10">No tickets.</div>
                )}
                {groups[key].map((o) => <Ticket key={o.id} order={o} onAdvance={advance} />)}
              </div>
            </div>
          );
        })}
      </div>

      <SettingsFAB testId="kds-settings-fab" />
    </div>
  );
}
