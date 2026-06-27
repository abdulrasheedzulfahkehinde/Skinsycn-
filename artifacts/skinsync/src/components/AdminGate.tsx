import { useState, useEffect } from "react";
import { Lock, Loader2 } from "lucide-react";

const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD ?? "";
const SESSION_KEY = "admin_unlocked";

export function AdminGate({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(SESSION_KEY) === "true");
  const [checking, setChecking] = useState(!unlocked);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Check if user is already admin in DB — skip password prompt if so
  useEffect(() => {
    if (unlocked) return;
    fetch("/api/users/me", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((data: { isAdmin?: boolean } | null) => {
        if (data?.isAdmin) {
          sessionStorage.setItem(SESSION_KEY, "true");
          setUnlocked(true);
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [unlocked]);

  if (checking) {
    return (
      <div className="min-h-[100dvh] bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (unlocked) return <>{children}</>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (input !== ADMIN_PASSWORD) {
      setError("Incorrect password. Try again.");
      setInput("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/promote", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: input }),
      });

      if (res.ok) {
        sessionStorage.setItem(SESSION_KEY, "true");
        setUnlocked(true);
      } else if (res.status === 401) {
        setError("You must be logged in to access the admin panel.");
      } else {
        setError("Admin promotion failed. Please try again.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-sm bg-card border border-border rounded-3xl p-8 shadow-xl text-center">
        <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-5">
          <Lock className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-2xl font-serif mb-2">Admin Access</h1>
        <p className="text-muted-foreground text-sm mb-6">Enter the admin password to continue.</p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            value={input}
            onChange={(e) => { setInput(e.target.value); setError(""); }}
            placeholder="Password"
            disabled={loading}
            className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
          />
          {error && <p className="text-destructive text-xs">{error}</p>}
          <button
            type="submit"
            disabled={loading || !input}
            className="w-full py-3 bg-primary text-primary-foreground rounded-full font-medium text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {loading ? "Verifying…" : "Unlock Admin Panel"}
          </button>
        </form>
      </div>
    </div>
  );
}
