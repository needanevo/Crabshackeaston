import { useNavigate } from "react-router-dom";
import { ShoppingCart, ChefHat, Monitor, Globe, BarChart3, Anchor } from "lucide-react";

const Tile = ({ to, label, sub, icon: Icon, color, testId }) => {
  const nav = useNavigate();
  return (
    <button
      data-testid={testId}
      onClick={() => nav(to)}
      className={`brutal-btn ${color} rounded-lg p-8 flex flex-col items-start gap-4 min-h-[220px] text-left`}
    >
      <div className="h-14 w-14 rounded-md border-2 border-shack-espresso bg-white/90 flex items-center justify-center">
        <Icon size={30} strokeWidth={2.5} />
      </div>
      <div>
        <div className="font-display text-3xl font-bold leading-tight">{label}</div>
        <div className="text-sm font-bold opacity-80 mt-1">{sub}</div>
      </div>
    </button>
  );
};

export default function Home() {
  return (
    <div className="min-h-screen bg-shack-parchment relative overflow-hidden">
      {/* Header ribbon */}
      <div className="bg-shack-yellow border-b-4 border-shack-espresso">
        <div className="max-w-7xl mx-auto px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 bg-shack-red border-2 border-shack-espresso rounded-md flex items-center justify-center shadow-brutal-sm">
              <Anchor size={30} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
              <div className="font-display text-3xl font-bold tracking-tight">THE CRAB SHACK</div>
              <div className="text-xs font-bold tracking-[0.3em] text-shack-espresso/70">OF EASTON, MD · POS SYSTEM</div>
            </div>
          </div>
          <div className="hidden md:block text-right">
            <div className="italic text-sm font-bold">&ldquo;The Best U-Turn You&rsquo;ll Ever Make!&rdquo;</div>
            <div className="text-xs font-bold text-shack-espresso/60">9639 Ocean Gateway · 410-822-7301</div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-14">
        <div className="mb-10">
          <div className="text-xs font-bold tracking-[0.3em] text-shack-red mb-2">CHOOSE YOUR STATION</div>
          <h1 className="font-display text-5xl md:text-6xl font-bold leading-none">
            Where are you working today?
          </h1>
          <p className="mt-3 text-lg font-bold text-shack-espresso/70 max-w-2xl">
            Every screen from front counter to back kitchen — connected, real-time, no more paper tickets.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Tile testId="tile-pos" to="/pos"   label="POS Terminal"   sub="Front counter · Take orders" icon={ShoppingCart} color="bg-shack-yellow" />
          <Tile testId="tile-kds" to="/kds"   label="Kitchen Board"  sub="Back of house · Ticket flow" icon={ChefHat}     color="bg-white" />
          <Tile testId="tile-front" to="/front" label="Order Ready Screen" sub="Customer-facing pickup display" icon={Monitor} color="bg-shack-navy text-white" />
          <Tile testId="tile-order" to="/order" label="Order Online"     sub="Public menu · Web ordering" icon={Globe} color="bg-white" />
          <Tile testId="tile-admin" to="/admin" label="Inventory & Reports" sub="Pricing · KPIs · QuickBooks CSV" icon={BarChart3} color="bg-shack-red text-white" />
        </div>

        <div className="mt-14 border-t-2 border-shack-espresso/20 pt-6 text-xs font-bold text-shack-espresso/60">
          Family-run since 2011 · Hand-picked seafood · If we won&rsquo;t eat it, you won&rsquo;t eat it.
        </div>
      </div>
    </div>
  );
}
