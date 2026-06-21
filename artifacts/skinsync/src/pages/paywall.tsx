import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useInitiatePayment, useGetPaymentStatus, getGetPaymentStatusQueryKey } from "@workspace/api-client-react";
import { Redirect, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";

export default function Paywall() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const { data: paymentStatus, isLoading: isPaymentLoading } = useGetPaymentStatus({
    query: {
      enabled: !!user,
      queryKey: getGetPaymentStatusQueryKey(),
      refetchInterval: (query) => (query.state.data?.status === 'unpaid' ? 3000 : false)
    }
  });

  const initiatePayment = useInitiatePayment();

  useEffect(() => {
    if (paymentStatus?.status === 'paid') {
      setLocation('/dashboard');
    }
  }, [paymentStatus?.status, setLocation]);

  const handlePayment = () => {
    if (!user?.email) return;
    setIsRedirecting(true);
    initiatePayment.mutate(
      { data: { email: user.email } },
      {
        onSuccess: (data) => {
          window.location.href = data.authorizationUrl;
        },
        onError: () => {
          setIsRedirecting(false);
        }
      }
    );
  };

  if (isAuthLoading || isPaymentLoading) {
    return <div className="min-h-[100dvh] flex items-center justify-center">Loading...</div>;
  }

  if (!user) return <Redirect to="/login" />;

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full">
        <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-8">
          <div className="w-12 h-12 bg-primary rounded-full animate-pulse" />
        </div>
        
        <h1 className="text-3xl font-serif mb-4">Unlock Your Regimen</h1>
        <p className="text-muted-foreground text-lg mb-8">
          A one-time activation fee of ₦500 gives you lifetime access to personalized challenges, AI assessments, and premium routines.
        </p>

        <button
          onClick={handlePayment}
          disabled={isRedirecting || initiatePayment.isPending}
          className="w-full py-4 bg-primary text-primary-foreground rounded-full font-medium text-lg hover-elevate shadow-lg disabled:opacity-50"
        >
          {isRedirecting || initiatePayment.isPending ? "Connecting to Paystack..." : "Pay ₦500 to Unlock"}
        </button>
      </div>
    </div>
  );
}