import { useParams } from "wouter";
import {
  useGetChallengeDay,
  getGetChallengeDayQueryKey,
  useCompleteChallengeDay,
  useGetActiveUserChallenge,
  getGetActiveUserChallengeQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Circle, Lightbulb, ShoppingBag } from "lucide-react";
import { Link } from "wouter";

export default function ChallengeDay() {
  const params = useParams<{ id: string; day: string }>();
  const challengeId = parseInt(params.id ?? "0");
  const dayNumber = parseInt(params.day ?? "1");
  const queryClient = useQueryClient();

  const { data: dayContent, isLoading } = useGetChallengeDay(
    challengeId,
    dayNumber,
    { query: { queryKey: getGetChallengeDayQueryKey(challengeId, dayNumber), enabled: !!challengeId && !!dayNumber } },
  );

  const { data: activeChallenge } = useGetActiveUserChallenge({
    query: { queryKey: getGetActiveUserChallengeQueryKey() },
  });

  const completeDay = useCompleteChallengeDay();

  const handleToggle = (type: "morning" | "evening") => {
    if (!activeChallenge?.id) return;
    completeDay.mutate(
      {
        userChallengeId: activeChallenge.id,
        dayNumber,
        data: {
          morningDone: type === "morning",
          eveningDone: type === "evening",
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetActiveUserChallengeQueryKey() });
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4 animate-pulse">
        <div className="h-8 w-40 bg-muted rounded" />
        <div className="h-32 bg-muted rounded-2xl" />
        <div className="h-32 bg-muted rounded-2xl" />
      </div>
    );
  }

  if (!dayContent) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Day content not found.</p>
        <Link href="/challenges" className="mt-4 inline-block text-primary underline">
          Back to challenges
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-8">
      <header>
        <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">Day {dayNumber}</p>
        <h1 className="text-3xl font-serif">{dayContent.title}</h1>
      </header>

      <section className="space-y-4">
        <h2 className="text-xl font-serif">Today's Routines</h2>

        <div
          data-testid="card-morning-routine"
          className="bg-card border border-border rounded-2xl p-5"
        >
          <div className="flex items-center gap-3 mb-3">
            <button
              data-testid="button-toggle-morning"
              onClick={() => handleToggle("morning")}
              className="text-primary"
            >
              <Circle className="w-6 h-6" />
            </button>
            <h3 className="font-semibold text-lg">Morning Routine</h3>
          </div>
          <p className="text-muted-foreground leading-relaxed">{dayContent.morningRoutine}</p>
        </div>

        <div
          data-testid="card-evening-routine"
          className="bg-card border border-border rounded-2xl p-5"
        >
          <div className="flex items-center gap-3 mb-3">
            <button
              data-testid="button-toggle-evening"
              onClick={() => handleToggle("evening")}
              className="text-primary"
            >
              <Circle className="w-6 h-6" />
            </button>
            <h3 className="font-semibold text-lg">Evening Routine</h3>
          </div>
          <p className="text-muted-foreground leading-relaxed">{dayContent.eveningRoutine}</p>
        </div>
      </section>

      {dayContent.tips && (
        <section className="bg-primary/5 border border-primary/20 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">Tip for Today</h3>
          </div>
          <p className="text-muted-foreground">{dayContent.tips}</p>
        </section>
      )}

      {dayContent.recommendedProducts && dayContent.recommendedProducts.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <ShoppingBag className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-serif">Recommended Products</h2>
          </div>
          <div className="space-y-3">
            {dayContent.recommendedProducts.map((product) => (
              <Link
                key={product.id}
                href={`/shop/${product.id}`}
                data-testid={`card-product-${product.id}`}
                className="flex items-center gap-4 bg-card border border-border rounded-2xl p-4 hover:border-primary transition-colors"
              >
                {product.imageUrl && (
                  <img src={product.imageUrl} alt={product.name} className="w-14 h-14 rounded-xl object-cover flex-none" />
                )}
                <div className="flex-1">
                  <p className="font-medium">{product.name}</p>
                  <p className="text-primary font-bold">
                    ₦{parseFloat(String(product.price)).toLocaleString()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
