import { useAuth } from "@workspace/replit-auth-web";
import { Redirect, Link } from "wouter";

export default function Landing() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  if (isAuthenticated) return <Redirect to="/dashboard" />;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-serif text-primary">SkinSync</h1>
        <div className="flex items-center gap-3">
          <Link href="/lola" className="px-4 py-2 text-primary text-sm font-medium hover:underline">
            Lola Natural Skincare
          </Link>
          <a href="/login" className="px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium hover-elevate">Log in</a>
        </div>
      </header>
      
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-full max-w-md mx-auto aspect-[3/4] rounded-2xl overflow-hidden mb-8 shadow-xl">
          <img src="/hero.png" alt="Glowing skin" className="w-full h-full object-cover" />
        </div>
        
        <h2 className="text-4xl font-serif mb-4">Your journey to radiant skin starts here.</h2>
        <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
          Personalized routines, daily challenges, and expert care powered by Lola Natural Skincare.
        </p>
        
        <a href="/login" className="w-full max-w-sm px-8 py-4 bg-primary text-primary-foreground rounded-full text-lg font-medium hover-elevate shadow-lg text-center block">
          Start Your Journey
        </a>

        <Link href="/lola" className="mt-4 text-sm text-muted-foreground hover:text-primary transition-colors">
          Learn about Lola Natural Skincare →
        </Link>
      </main>
    </div>
  );
}
