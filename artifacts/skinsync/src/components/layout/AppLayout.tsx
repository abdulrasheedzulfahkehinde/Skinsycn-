import { Link } from "wouter";
import { 
  Home, 
  Target, 
  ShoppingBag, 
  MapPin, 
  LogOut,
  Package,
  Users,
  Leaf,
  BookOpen
} from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

export function AppLayout({ children, admin }: { children: React.ReactNode, admin?: boolean }) {
  const { logout } = useAuth();
  
  const navItems = admin ? [
    { icon: Home, label: "Dashboard", href: "/admin" },
    { icon: ShoppingBag, label: "Products", href: "/admin/products" },
    { icon: Package, label: "Orders", href: "/admin/orders" },
    { icon: Users, label: "Users", href: "/admin/users" },
    { icon: Leaf, label: "Lola Brand", href: "/admin/brand" },
  ] : [
    { icon: Home, label: "Hub", href: "/dashboard" },
    { icon: Target, label: "Challenges", href: "/challenges" },
    { icon: ShoppingBag, label: "Shop", href: "/shop" },
    { icon: Leaf, label: "Lola", href: "/lola" },
    { icon: MapPin, label: "Stores", href: "/store-locations" },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 px-4 py-3 flex justify-between items-center pb-safe">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className="flex flex-col items-center text-muted-foreground hover:text-primary transition-colors">
            <item.icon className="w-5 h-5 mb-1" />
            <span className="text-[9px] font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-card border-r border-border flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-serif text-primary">SkinSync {admin && <span className="text-sm text-muted-foreground">Admin</span>}</h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors">
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>
        
        <div className="p-4 mt-auto border-t border-border">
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
