import useSWR from "swr";
import { useNavigate } from "react-router-dom";
import { getActiveOrders } from "@/lib/api";
import { Anchor, ArrowLeft } from "lucide-react";
import SettingsFAB from "@/components/SettingsFAB";

export default function FrontDisplay() {
  const nav = useNavigate();
  const { data: orders = [] } = useSWR("active-orders-front", getActiveOrders, { refreshInterval: 2000 });

  const ready = orders.filter(o => o.status === "ready");
  const cooking = orders.filter(o => o.status === "preparing" || o.status === "paid");

  return (
    <div className="min-h-screen bg-shack-espresso text-white relative">
      {/* Header */}
      <div className="bg-shack-yellow border-b-4 border-shack-espresso">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button data-testid="front-back"
                    onClick={() => nav("/")}
                    className="brutal-btn h-12 w-12 bg-white text-shack-espresso rounded-md flex items-center justify-center">
              <ArrowLeft size={22}/>
            </button>
            <div className="h-14 w-14 bg-shack-red border-2 border-shack-espresso rounded-md flex items-center justify-center">
              <Anchor size={30} className="text-white" strokeWidth={2.5}/>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-shack-espresso leading-none">ORDER STATUS</div>
              <div className="text-xs font-bold tracking-[0.3em] text-shack-espresso/70">THE CRAB SHACK OF EASTON</div>
            </div>
          </div>
          <div className="hidden md:block text-right text-shack-espresso">
            <div className="font-display text-2xl font-bold tabular-nums">
              {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric'})}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6 p-6" style={{ minHeight: "calc(100vh - 82px)" }}>
        {/* Ready pile */}
        <div className="col-span-12 md:col-span-8 bg-shack-navy border-4 border-shack-yellow rounded-lg overflow-hidden flex flex-col">
          <div className="bg-shack-red border-b-4 border-shack-yellow px-6 py-4">
            <div className="font-display text-4xl font-bold tracking-wide">READY FOR PICKUP</div>
            <div className="text-sm font-bold text-white/80 tracking-widest">Bring your number to the counter</div>
          </div>
          <div className="flex-1 p-6 overflow-y-auto">
            {ready.length === 0 && (
              <div className="text-center text-white/50 font-display text-2xl py-20">
                No orders ready &mdash; hang tight!
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {ready.map((o) => (
                <div key={o.id}
                     data-testid={`front-ready-${o.order_number}`}
                     className="bg-shack-yellow text-shack-espresso border-4 border-shack-espresso rounded-lg p-4 shadow-brutal
                                animate-pulse-slow flex flex-col items-center justify-center min-h-[140px]">
                  <div className="text-xs font-bold tracking-widest">ORDER</div>
                  <div className="font-display font-bold text-6xl leading-none my-1 tabular-nums">
                    #{o.order_number}
                  </div>
                  {o.customer_name && (
                    <div className="text-xs font-bold uppercase mt-1 line-clamp-1 max-w-full">
                      {o.customer_name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Now cooking */}
        <div className="col-span-12 md:col-span-4 bg-shack-navyDark border-2 border-shack-yellow rounded-lg overflow-hidden flex flex-col">
          <div className="bg-shack-espresso border-b-2 border-shack-yellow px-4 py-3">
            <div className="font-display text-xl font-bold text-shack-yellow">NOW COOKING</div>
            <div className="text-xs font-bold text-shack-yellow/60">Almost there…</div>
          </div>
          <div className="flex-1 p-4 space-y-2 overflow-y-auto">
            {cooking.length === 0 && (
              <div className="text-center text-white/50 font-bold py-8">Kitchen's caught up.</div>
            )}
            {cooking.map((o) => (
              <div key={o.id}
                   data-testid={`front-cooking-${o.order_number}`}
                   className="bg-white text-shack-espresso border-2 border-shack-espresso rounded-md px-3 py-2 flex items-center justify-between">
                <div className="font-display font-bold text-2xl tabular-nums">#{o.order_number}</div>
                <div className="text-[10px] font-bold uppercase tracking-widest bg-shack-yellow border border-shack-espresso rounded px-2 py-0.5">
                  {o.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <SettingsFAB testId="front-settings-fab" />
    </div>
  );
}
