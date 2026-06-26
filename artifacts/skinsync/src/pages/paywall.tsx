import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useInitiatePayment, useGetPaymentStatus, getGetPaymentStatusQueryKey } from "@workspace/api-client-react";
import { Redirect, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, LayoutDashboard, Leaf, ShoppingBag, Lock, CheckCircle2 } from "lucide-react";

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
        onSuccess: (data) => { window.location.href = data.authorizationUrl; },
        onError: () => { setIsRedirecting(false); }
      }
    );
  };

  if (isAuthLoading || isPaymentLoading) {
    return <div className="min-h-[100dvh] flex items-center justify-center">Loading...</div>;
  }

  if (!user) return <Redirect to="/login" />;

  const benefits = [
    {
      icon: Camera,
      title: "Smart Skin Assessment",
      desc: "Upload a photo or chat with our advanced AI to pinpoint exactly what your skin needs.",
    },
    {
      icon: LayoutDashboard,
      title: "Step-by-Step Challenge Dashboard",
      desc: "Access your daily drip-feed routine tracker — 3-day, 14-day, or 30-day tracks — so you know exactly what to do every morning and night.",
    },
    {
      icon: Leaf,
      title: "Exclusive Lola Natural Skincare Recommendations",
      desc: "No more guessing games. Get matched with highly effective, trusted products based on your exact skin issue.",
    },
    {
      icon: ShoppingBag,
      title: "In-App Ordering",
      desc: "Browse reviews, view store locations, and place product orders seamlessly right inside your dashboard.",
    },
  ];

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center p-6">
      <div className="max-w-lg w-full">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-medium px-4 py-1.5 rounded-full mb-5">
            ✨ One-time activation — lifetime access
          </div>
          <h1 className="text-4xl font-serif mb-3 leading-tight">
            Ready to Say Goodbye to<br />Skin Overwhelm?
          </h1>
          <p className="text-muted-foreground text-base">
            Activate your personalized skincare challenge today.
          </p>
        </div>

        {/* Value prop */}
        <div className="bg-card border border-border rounded-2xl p-5 mb-6">
          <p className="text-sm text-muted-foreground leading-relaxed">
            For <strong className="text-foreground">less than the price of a cold drink</strong>, get a tailored daily routine, a professional AI skin analysis, and direct access to proven solutions that actually work for your skin type.
          </p>
        </div>

        {/* Benefits */}
        <div className="mb-6">
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">
            What you get instantly for just ₦500:
          </p>
          <div className="space-y-4">
            {benefits.map((b, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-none">
                  <b.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{b.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={handlePayment}
          disabled={isRedirecting || initiatePayment.isPending}
          className="w-full py-4 bg-primary text-primary-foreground rounded-full font-semibold text-lg shadow-lg disabled:opacity-50 mb-4"
        >
          {isRedirecting || initiatePayment.isPending ? "Connecting to payment..." : "Unlock Full Access — ₦500"}
        </button>

        {/* Trust banner */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Lock className="w-3.5 h-3.5" />
          <span>Safe, Fast &amp; Secure · Verified instantly · Dashboard opens immediately</span>
        </div>

      </div>
    </div>
  );
}
