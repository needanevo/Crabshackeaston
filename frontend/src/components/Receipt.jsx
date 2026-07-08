import { forwardRef } from "react";

/**
 * Thermal-receipt style printable component.
 * Wrapped in element#printable-receipt for the @media print rules.
 */
export const Receipt = forwardRef(function Receipt({ order }, ref) {
  if (!order) return null;
  const dt = new Date(order.created_at);
  return (
    <div id="printable-receipt" ref={ref}
         className="bg-white text-black font-mono p-6 max-w-sm mx-auto
                    border-2 border-dashed border-stone-400 rounded"
         data-testid="receipt-container">
      <div className="text-center mb-3">
        <div className="text-xl font-bold tracking-widest">THE CRAB SHACK</div>
        <div className="text-xs">OF EASTON, MD</div>
        <div className="text-xs">9639 Ocean Gateway · (410) 822-7301</div>
        <div className="text-xs italic mt-1">&ldquo;The Best U-Turn You&rsquo;ll Ever Make!&rdquo;</div>
      </div>
      <div className="border-t border-b border-dashed border-stone-400 py-2 my-2 text-xs">
        <div>Order #: <span className="font-bold">{order.order_number}</span></div>
        <div>Date:    {dt.toLocaleString()}</div>
        {order.customer_name && <div>Customer: {order.customer_name}</div>}
        <div>Type:    {order.order_type?.toUpperCase()}</div>
      </div>

      <table className="w-full text-xs">
        <tbody>
          {order.items.map((it, i) => (
            <tr key={i} className="align-top">
              <td className="py-0.5 pr-2">{it.quantity} × {it.name}</td>
              <td className="py-0.5 text-right tabular-nums">${it.subtotal.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t border-dashed border-stone-400 mt-2 pt-2 text-xs">
        <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">${order.subtotal.toFixed(2)}</span></div>
        <div className="flex justify-between"><span>Tax (6%)</span><span className="tabular-nums">${order.tax.toFixed(2)}</span></div>
        <div className="flex justify-between font-bold text-sm mt-1">
          <span>TOTAL</span><span className="tabular-nums">${order.total.toFixed(2)}</span>
        </div>
        {order.payment_method && (
          <div className="text-right mt-1">PAID · {order.payment_method.toUpperCase()}</div>
        )}
      </div>

      <div className="text-center text-xs mt-3">
        <div>Thank you — See ya next time!</div>
        <div className="mt-1 text-[10px]">crabshackofeaston.com</div>
      </div>
    </div>
  );
});

export default Receipt;
