import { useAuth } from "@workspace/replit-auth-web";
import { Redirect } from "wouter";

export default function Login() {
  const { isAuthenticated, isLoading } = useAuth();
  const params = new URLSearchParams(window.location.search);
  const returnTo = params.get("returnTo") || "/dashboard";

  if (isLoading) return <div className="min-h-[100dvh] flex items-center justify-center">Loading...</div>;
  if (isAuthenticated) return <Redirect to={returnTo} />;

  const handleLogin = () => {
    window.location.href = `/api/login?returnTo=${encodeURIComponent(returnTo)}`;
  };

  return (
    <div className="min-h-[100dvh] bg-secondary flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm bg-card p-8 rounded-3xl shadow-xl text-center">
        <h1 className="text-3xl font-serif text-primary mb-2">SkinSync</h1>
        <p className="text-muted-foreground mb-8">Welcome back to your skincare sanctuary.</p>
        
        <button 
          onClick={handleLogin}
          className="w-full px-6 py-4 bg-primary text-primary-foreground rounded-full font-medium hover-elevate shadow-md transition-transform active:scale-95"
        >
          Continue with Replit
        </button>
      </div>
    </div>
  );
}