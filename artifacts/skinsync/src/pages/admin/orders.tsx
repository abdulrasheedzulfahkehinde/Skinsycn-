import {
  useAdminListOrders,
  getAdminListOrdersQueryKey,
  useAdminUpdateOrder,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
type OrderStatus = (typeof STATUSES)[number];

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: orders, isLoading } = useAdminListOrders({
    query: { queryKey: getAdminListOrdersQueryKey() },
  });

  const updateOrder = useAdminUpdateOrder();

  const handleStatusChange = (orderId: number, status: OrderStatus) => {
    updateOrder.mutate(
      { orderId, data: { status } },
      {
        onSuccess: () => {
          toast({ title: "Order status updated" });
          queryClient.invalidateQueries({ queryKey: getAdminListOrdersQueryKey() });
        },
      },
    );
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-serif mb-8">Orders</h1>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-muted rounded-xl" />)}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left p-4 font-medium">Order</th>
                <th className="text-left p-4 font-medium">Customer</th>
                <th className="text-left p-4 font-medium">Total</th>
                <th className="text-left p-4 font-medium">Date</th>
                <th className="text-left p-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders?.map((order) => (
                <tr key={order.id} data-testid={`row-order-${order.id}`} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="p-4 font-medium">#{order.id}</td>
                  <td className="p-4">
                    <p className="font-medium">{order.shippingName}</p>
                    <p className="text-xs text-muted-foreground">{order.shippingPhone}</p>
                  </td>
                  <td className="p-4 font-bold text-primary">₦{parseFloat(String(order.totalAmount)).toLocaleString()}</td>
                  <td className="p-4 text-muted-foreground">{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td className="p-4">
                    <select
                      data-testid={`select-status-${order.id}`}
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                      className={`text-xs px-2 py-1 rounded-full font-medium border-0 cursor-pointer ${STATUS_COLORS[order.status] ?? "bg-muted"}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
