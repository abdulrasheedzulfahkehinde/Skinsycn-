import { useGetAdminStats, getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { Users, CreditCard, ShoppingBag, TrendingUp, Package, Target } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useGetAdminStats({
    query: { queryKey: getGetAdminStatsQueryKey() }
  });

  if (isLoading) {
    return <div className="p-6">Loading stats...</div>;
  }

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Paid Users", value: stats?.paidUsers, icon: CreditCard, color: "text-green-500", bg: "bg-green-500/10" },
    { label: "Total Revenue", value: `₦${stats?.totalRevenue?.toLocaleString()}`, icon: TrendingUp, color: "text-primary", bg: "bg-primary/10" },
    { label: "Total Orders", value: stats?.totalOrders, icon: ShoppingBag, color: "text-purple-500", bg: "bg-purple-500/10" },
    { label: "Active Challengers", value: stats?.activeChallengers, icon: Target, color: "text-orange-500", bg: "bg-orange-500/10" },
    { label: "Total Products", value: stats?.totalProducts, icon: Package, color: "text-rose-500", bg: "bg-rose-500/10" },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-serif mb-8">Platform Overview</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat, i) => (
          <div key={i} className="bg-card border border-border rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 rounded-xl ${stat.bg}`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
            <div>
              <p className="text-muted-foreground font-medium mb-1">{stat.label}</p>
              <h2 className="text-3xl font-bold">{stat.value || 0}</h2>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}