import { useListChallenges, getListChallengesQueryKey, useStartUserChallenge } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Clock, Target } from "lucide-react";

export default function Challenges() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: challenges, isLoading } = useListChallenges({
    query: { queryKey: getListChallengesQueryKey() }
  });

  const startChallenge = useStartUserChallenge();

  const handleStart = (id: number) => {
    startChallenge.mutate({ data: { challengeId: id } }, {
      onSuccess: () => {
        setLocation('/dashboard');
      }
    });
  };

  if (isLoading) {
    return <div className="p-6">Loading challenges...</div>;
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-serif mb-2">Challenges</h1>
        <p className="text-muted-foreground">Commit to a routine and see real results.</p>
      </header>

      <div className="space-y-6">
        {challenges?.map((challenge) => (
          <div key={challenge.id} className="bg-card border border-border rounded-3xl p-6 shadow-sm">
            <h2 className="text-2xl font-serif mb-2">{challenge.name}</h2>
            <p className="text-muted-foreground mb-6">{challenge.description}</p>
            
            <div className="flex gap-4 mb-6">
              <div className="flex items-center gap-2 text-sm bg-secondary px-3 py-1.5 rounded-full">
                <Clock className="w-4 h-4 text-primary" />
                <span>{challenge.durationDays} Days</span>
              </div>
              {challenge.targetConditions.length > 0 && (
                <div className="flex items-center gap-2 text-sm bg-secondary px-3 py-1.5 rounded-full">
                  <Target className="w-4 h-4 text-primary" />
                  <span className="capitalize">{challenge.targetConditions[0]}</span>
                </div>
              )}
            </div>

            <button 
              onClick={() => handleStart(challenge.id)}
              disabled={startChallenge.isPending}
              className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-medium hover-elevate"
            >
              Start Challenge
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}