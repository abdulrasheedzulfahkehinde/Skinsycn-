import { useAdminListUsers, getAdminListUsersQueryKey } from "@workspace/api-client-react";
import { Users, CheckCircle, XCircle } from "lucide-react";

export default function AdminUsers() {
  const { data: users, isLoading } = useAdminListUsers({
    query: { queryKey: getAdminListUsersQueryKey() },
  });

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-3xl font-serif mb-8">Users</h1>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-muted rounded-xl" />)}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left p-4 font-medium">User</th>
                <th className="text-left p-4 font-medium">Payment</th>
                <th className="text-left p-4 font-medium">Admin</th>
                <th className="text-left p-4 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users?.map((user) => (
                <tr key={user.id} data-testid={`row-user-${user.id}`} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="p-4">
                    <p className="font-medium">{[user.firstName, user.lastName].filter(Boolean).join(" ") || "—"}</p>
                    <p className="text-xs text-muted-foreground">{user.email ?? "No email"}</p>
                  </td>
                  <td className="p-4">
                    <span
                      data-testid={`status-payment-${user.id}`}
                      className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                        user.paymentStatus === "paid" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {user.paymentStatus}
                    </span>
                  </td>
                  <td className="p-4">
                    {user.isAdmin ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : (
                      <XCircle className="w-5 h-5 text-muted-foreground/30" />
                    )}
                  </td>
                  <td className="p-4 text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!users || users.length === 0) && (
            <div className="text-center py-12">
              <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No users yet</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
