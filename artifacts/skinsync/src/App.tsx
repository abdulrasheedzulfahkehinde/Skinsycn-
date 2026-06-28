import React from "react";
import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import { useGetPaymentStatus, getGetPaymentStatusQueryKey } from "@workspace/api-client-react";

import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Paywall from "@/pages/paywall";
import Onboarding from "@/pages/onboarding";
import Dashboard from "@/pages/dashboard";
import Challenges from "@/pages/challenges";
import ChallengeDay from "@/pages/challenges-day";
import Shop from "@/pages/shop";
import ProductDetail from "@/pages/product-detail";
import Orders from "@/pages/orders";
import Checkout from "@/pages/checkout";
import StoreLocations from "@/pages/store-locations";
import LolaPage from "@/pages/lola";
import ChatPage from "@/pages/chat";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminProducts from "@/pages/admin/products";
import AdminChallenges from "@/pages/admin/challenges";
import AdminOrders from "@/pages/admin/orders";
import AdminUsers from "@/pages/admin/users";
import AdminBrand from "@/pages/admin/brand";
import { AppLayout } from "@/components/layout/AppLayout";
import { AdminGate } from "@/components/AdminGate";

const queryClient = new QueryClient();

function useProtectedRoute() {
  const { isLoading, isAuthenticated } = useAuth();
  const [location] = useLocation();
  const { data: paymentStatus, isLoading: isPaymentLoading } = useGetPaymentStatus({
    query: {
      enabled: isAuthenticated,
      queryKey: getGetPaymentStatusQueryKey(),
    },
  });
  const [isAdmin, setIsAdmin] = React.useState(false);
  React.useEffect(() => {
    if (!isAuthenticated) return;
    fetch("/api/users/me", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((d: { isAdmin?: boolean } | null) => { if (d?.isAdmin) setIsAdmin(true); })
      .catch(() => {});
  }, [isAuthenticated]);
  return { isLoading, isAuthenticated, isPaymentLoading, paymentStatus, location, isAdmin };
}

function MemberPage({ Page }: { Page: React.ComponentType }) {
  const { isLoading, isAuthenticated, isPaymentLoading, paymentStatus, isAdmin } = useProtectedRoute();
  if (isLoading) return <div className="flex h-[100dvh] items-center justify-center"><div className="animate-pulse text-primary">Loading…</div></div>;
  if (!isAuthenticated) return <Redirect to="/login" />;
  if (!isAdmin && !isPaymentLoading && paymentStatus?.status === "unpaid") return <Redirect to="/paywall" />;
  return <AppLayout><Page /></AppLayout>;
}

function AdminPage({ Page }: { Page: React.ComponentType }) {
  const { isLoading, isAuthenticated, location } = useProtectedRoute();
  if (isLoading) return <div className="flex h-[100dvh] items-center justify-center"><div className="animate-pulse text-primary">Loading…</div></div>;
  if (!isAuthenticated) return <Redirect to={`/login?returnTo=${encodeURIComponent(location)}`} />;
  return (
    <AdminGate>
      <AppLayout admin>
        <Page />
      </AppLayout>
    </AdminGate>
  );
}

// Concrete page wrappers — required for Wouter v3 `component` prop
const OnboardingPage  = () => <MemberPage Page={Onboarding} />;
const DashboardPage   = () => <MemberPage Page={Dashboard} />;
const ChallengesPage  = () => <MemberPage Page={Challenges} />;
const ChallengeDayPage = () => <MemberPage Page={ChallengeDay} />;
const ShopPage        = () => <MemberPage Page={Shop} />;
const ProductDetailPage = () => <MemberPage Page={ProductDetail} />;
const OrdersPage      = () => <MemberPage Page={Orders} />;
const CheckoutPage    = () => <MemberPage Page={Checkout} />;
const StoreLocationsPage = () => <MemberPage Page={StoreLocations} />;
const ChatPageWrapper    = () => <MemberPage Page={ChatPage} />;

const AdminDashboardPage   = () => <AdminPage Page={AdminDashboard} />;
const AdminProductsPage    = () => <AdminPage Page={AdminProducts} />;
const AdminChallengesPage  = () => <AdminPage Page={AdminChallenges} />;
const AdminOrdersPage      = () => <AdminPage Page={AdminOrders} />;
const AdminUsersPage       = () => <AdminPage Page={AdminUsers} />;
const AdminBrandPage       = () => <AdminPage Page={AdminBrand} />;

function Router() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/"               component={Landing} />
      <Route path="/login"          component={Login} />
      <Route path="/paywall"        component={Paywall} />
      <Route path="/lola"           component={LolaPage} />

      {/* Member */}
      <Route path="/onboarding"     component={OnboardingPage} />
      <Route path="/dashboard"      component={DashboardPage} />
      <Route path="/challenges"     component={ChallengesPage} />
      <Route path="/challenges/:id/day/:day" component={ChallengeDayPage} />
      <Route path="/shop"           component={ShopPage} />
      <Route path="/shop/:id"       component={ProductDetailPage} />
      <Route path="/orders"         component={OrdersPage} />
      <Route path="/orders/new"     component={CheckoutPage} />
      <Route path="/store-locations" component={StoreLocationsPage} />
      <Route path="/chat"           component={ChatPageWrapper} />

      {/* Admin — password gated */}
      <Route path="/admin"             component={AdminDashboardPage} />
      <Route path="/admin/products"    component={AdminProductsPage} />
      <Route path="/admin/challenges"  component={AdminChallengesPage} />
      <Route path="/admin/orders"      component={AdminOrdersPage} />
      <Route path="/admin/users"       component={AdminUsersPage} />
      <Route path="/admin/brand"       component={AdminBrandPage} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
