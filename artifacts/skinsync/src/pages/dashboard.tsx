import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { 
  useGetDashboardSummary, 
  getGetDashboardSummaryQueryKey,
  useCompleteChallengeDay
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { CheckCircle2, Circle, Flame, ChevronRight, Settings, MessageCircle, Sparkles } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Dashboard() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    fetch("/api/users/me", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((d: { isAdmin?: boolean } | null) => { if (d?.isAdmin) setIsAdmin(true); })
      .catch(() => {});
  }, []);
  const queryClient = useQueryClient();
  
  const { data: summary, isLoading } = useGetDashboardSummary({
    query: {
      queryKey: getGetDashboardSummaryQueryKey()
    }
  });

  const completeDay = useCompleteChallengeDay();

  const handleToggleRoutine = (type: 'morning' | 'evening', currentValue: boolean) => {
    if (!summary?.activeChallenge?.id) return;
    
    // Optimistic update logic would go here if needed, but we'll just trigger the mutation
    if (!summary?.activeChallenge?.id) return;
    completeDay.mutate({
      userChallengeId: summary.activeChallenge.id,
      dayNumber: summary.activeChallenge.currentDay,
      data: {
        morningDone: type === 'morning' ? !currentValue : false,
        eveningDone: type === 'evening' ? !currentValue : false
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      }
    });
  };

  if (isLoading) {
    return <div className="p-6 space-y-4 animate-pulse">
      <div className="h-8 w-48 bg-muted rounded"></div>
      <div className="h-32 bg-muted rounded-2xl"></div>
    </div>;
  }

  return (
    <div className="p-6 space-y-8 max-w-2xl mx-auto">
      <header className="flex justify-between items-end">
        <div>
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider mb-1">WELCOME BACK</p>
          <h1 className="text-3xl font-serif">{user?.firstName || 'Beautiful'}</h1>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link href="/admin">
              <button className="flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1.5 rounded-full text-sm font-medium hover:bg-primary/20 transition-colors">
                <Settings className="w-3.5 h-3.5" />
                Admin
              </button>
            </Link>
          )}
          <div className="flex items-center gap-2 bg-accent text-primary px-3 py-1.5 rounded-full">
            <Flame className="w-4 h-4" />
            <span className="font-bold">{summary?.streakDays || 0}</span>
          </div>
        </div>
      </header>

      {/* Lola AI Chat Card */}
      <Link href="/onboarding">
        <div className="block bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-2xl p-5 shadow-md hover:shadow-lg transition-all cursor-pointer">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center flex-none">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-lg">Chat with Lola AI</p>
              <p className="text-primary-foreground/80 text-sm">Get your personalized skin assessment</p>
            </div>
            <MessageCircle className="w-5 h-5 opacity-70" />
          </div>
        </div>
      </Link>

      {/* Active Challenge */}
      <section>
        <h2 className="text-xl font-serif mb-4">Your Challenge</h2>
        {summary?.activeChallenge ? (
          <Link href={`/challenges/${summary.activeChallenge.challengeId}/day/${summary.activeChallenge.currentDay}`}>
            <div className="block bg-card border border-border rounded-2xl p-5 hover-elevate cursor-pointer shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-medium text-lg mb-1">{summary.activeChallenge.challenge?.name}</h3>
                  <p className="text-muted-foreground text-sm">Day {summary.activeChallenge.currentDay}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-primary h-full transition-all duration-1000 ease-out"
                  style={{ width: `${summary.progressPercent}%` }}
                />
              </div>
            </div>
          </Link>
        ) : (
          <div className="bg-secondary rounded-2xl p-6 text-center">
            <p className="text-muted-foreground mb-4">You aren't active in any challenge.</p>
            <Link href="/challenges" className="inline-block px-6 py-3 bg-primary text-primary-foreground rounded-full font-medium">
              Find a Challenge
            </Link>
          </div>
        )}
      </section>

      {/* Today's Routine */}
      {summary?.currentDayContent && (
        <section>
          <h2 className="text-xl font-serif mb-4">Today's Routine</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-4 bg-card border border-border p-4 rounded-2xl hover-elevate">
              <button className="text-muted-foreground hover:text-primary transition-colors">
                <Circle className="w-6 h-6" />
              </button>
              <div className="flex-1">
                <p className="font-medium">Morning Routine</p>
                <p className="text-sm text-muted-foreground line-clamp-1">{summary.currentDayContent.morningRoutine}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 bg-card border border-border p-4 rounded-2xl hover-elevate">
              <button className="text-muted-foreground hover:text-primary transition-colors">
                <Circle className="w-6 h-6" />
              </button>
              <div className="flex-1">
                <p className="font-medium">Evening Routine</p>
                <p className="text-sm text-muted-foreground line-clamp-1">{summary.currentDayContent.eveningRoutine}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recommended Products */}
      {summary?.recommendedProducts && summary.recommendedProducts.length > 0 && (
        <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-serif">Recommended for You</h2>
            <Link href="/shop" className="text-sm font-medium text-primary">View all</Link>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory hide-scrollbar -mx-6 px-6">
            {summary.recommendedProducts.map(product => (
              <Link key={product.id} href={`/shop/${product.id}`} className="snap-start flex-none w-48 block">
                <div className="bg-card border border-border rounded-2xl overflow-hidden hover-elevate group">
                  <div className="aspect-square bg-secondary relative overflow-hidden">
                    {product.imageUrl && (
                      <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-sm line-clamp-1 mb-1">{product.name}</h3>
                    <p className="text-primary font-bold text-sm">₦{product.price.toLocaleString()}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}