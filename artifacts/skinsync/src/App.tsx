import { Switch, Route, Router as WouterRouter, Redirect, useLocation, useRoute } from "wouter";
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
import AdminDashboard from "@/pages/admin/dashboard";
import AdminProducts from "@/pages/admin/products";
import AdminOrders from "@/pages/admin/orders";
import AdminUsers from "@/pages/admin/users";
import AdminBrand from "@/pages/admin/brand";
import { AppLayout } from "@/components/layout/AppLayout";
import { AdminGate } from "@/components/AdminGate";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, isAdminPage = false, ...rest }: any) {
  const { isLoading: isAuthLoading, isAuthenticated } = useAuth();
  const { data: paymentStatus, isLoading: isPaymentLoading } = useGetPaymentStatus({
    query: {
      enabled: isAuthenticated && !isAdminPage,
      queryKey: getGetPaymentStatusQueryKey()
    }
  });

  if (isAuthLoading) return <div className="flex h-[100dvh] items-center justify-center"><div className="animate-pulse">Loading...</div></div>;
  if (!isAuthenticated) return <Redirect to="/login" />;

  if (!isAdminPage && !isPaymentLoading && paymentStatus?.status === 'unpaid') {
    return <Redirect to="/paywall" />;
  }

  return (
    <AppLayout admin={isAdminPage}>
      <Component {...rest} />
    </AppLayout>
  );
}

function AdminRoute({ component: Component }: { component: React.ComponentType<any> }) {
  const { isLoading, isAuthenticated } = useAuth();
  const [location] = useLocation();

  if (isLoading) return <div className="flex h-[100dvh] items-center justify-center"><div className="animate-pulse">Loading...</div></div>;
  if (!isAuthenticated) return <Redirect to={`/login?returnTo=${encodeURIComponent(location)}`} />;

  return (
    <AdminGate>
      <AppLayout admin>
        <Component />
      </AppLayout>
    </AdminGate>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/paywall" component={Paywall} />
      <Route path="/lola" component={LolaPage} />
      
      <Route path="/onboarding">
        {() => <ProtectedRoute component={Onboarding} />}
      </Route>
      <Route path="/dashboard">
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      <Route path="/challenges">
        {() => <ProtectedRoute component={Challenges} />}
      </Route>
      <Route path="/challenges/:id/day/:day">
        {() => <ProtectedRoute component={ChallengeDay} />}
      </Route>
      <Route path="/shop">
        {() => <ProtectedRoute component={Shop} />}
      </Route>
      <Route path="/shop/:id">
        {() => <ProtectedRoute component={ProductDetail} />}
      </Route>
      <Route path="/orders">
        {() => <ProtectedRoute component={Orders} />}
      </Route>
      <Route path="/orders/new">
        {() => <ProtectedRoute component={Checkout} />}
      </Route>
      <Route path="/store-locations">
        {() => <ProtectedRoute component={StoreLocations} />}
      </Route>

      {/* Admin Routes — password gated */}
      <Route path="/admin">
        {() => <AdminRoute component={AdminDashboard} />}
      </Route>
      <Route path="/admin/products">
        {() => <AdminRoute component={AdminProducts} />}
      </Route>
      <Route path="/admin/orders">
        {() => <AdminRoute component={AdminOrders} />}
      </Route>
      <Route path="/admin/users">
        {() => <AdminRoute component={AdminUsers} />}
      </Route>
      <Route path="/admin/brand">
        {() => <AdminRoute component={AdminBrand} />}
      </Route>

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
