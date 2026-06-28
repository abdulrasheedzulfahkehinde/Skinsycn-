import { Link, useLocation } from "wouter";
import { 
  Home, 
  Target, 
  ShoppingBag, 
  MessageCircle,
  LogOut,
  Package,
  Users,
  Leaf,
  Settings,
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useState, useEffect } from "react";

function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    fetch("/api/users/me", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((data: { isAdmin?: boolean } | null) => {
        if (data?.isAdmin) setIsAdmin(true);
      })
      .catch(() => {});
  }, []);
  return isAdmin;
}

export function AppLayout({ children, admin }: { children: React.ReactNode, admin?: boolean }) {
  const { logout } = useAuth();
  const [location] = useLocation();
  const isAdmin = useIsAdmin();

  const memberNavItems = [
    { icon: Home, label: "Hub", href: "/dashboard" },
    { icon: MessageCircle, label: "Lola AI", href: "/chat" },
    { icon: Target, label: "Challenges", href: "/challenges" },
    { icon: ShoppingBag, label: "Shop", href: "/shop" },
    { icon: Leaf, label: "Lola", href: "/lola" },
  ];

  const adminNavItems = [
    { icon: Home, label: "Dashboard", href: "/admin" },
    { icon: ShoppingBag, label: "Products", href: "/admin/products" },
    { icon: Target, label: "Challenges", href: "/admin/challenges" },
    { icon: Package, label: "Orders", href: "/admin/orders" },
    { icon: Users, label: "Users", href: "/admin/users" },
    { icon: Leaf, label: "Lola Brand", href: "/admin/brand" },
  ];

  const navItems = admin ? adminNavItems : memberNavItems;

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 px-4 py-3 flex justify-between items-center pb-safe">
        {navItems.map((item) => {
          const active = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center transition-colors ${active ? "text-primary" : "text-muted-foreground hover:text-primary"}`}>
              <item.icon className="w-5 h-5 mb-1" />
              <span className="text-[9px] font-medium">{item.label}</span>
            </Link>
          );
        })}
        {!admin && isAdmin && (
          <Link href="/admin" className="flex flex-col items-center text-amber-600 hover:text-amber-700 transition-colors">
            <Settings className="w-5 h-5 mb-1" />
            <span className="text-[9px] font-medium">Admin</span>
          </Link>
        )}
      </nav>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-card border-r border-border flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-serif text-primary">
            SkinSync {admin && <span className="text-sm text-muted-foreground">Admin</span>}
          </h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const active = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${active ? "bg-primary/10 text-primary font-semibold" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}

          {!admin && isAdmin && (
            <Link
              href="/admin"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-amber-600 hover:bg-amber-50 hover:text-amber-700 transition-colors border border-amber-200 mt-4"
            >
              <Settings className="w-5 h-5" />
              <span className="font-medium">Admin Panel</span>
            </Link>
          )}
        </nav>
        
        <div className="p-4 mt-auto border-t border-border">
          {admin && (
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-muted-foreground hover:bg-secondary transition-colors mb-1"
            >
              <Home className="w-5 h-5" />
              <span className="font-medium">Back to App</span>
            </Link>
          )}
          <button onClick={logout} className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-destructive hover:bg-destructive/10 transition-colors">
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-0 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
