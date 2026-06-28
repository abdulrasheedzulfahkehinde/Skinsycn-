import { useState, useEffect } from "react";
import { Plus, Trash2, Loader2, Target, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface Challenge {
  id: number;
  name: string;
  description: string;
  durationDays: number;
  targetConditions: string[];
  createdAt: string;
}

interface ChallengeForm {
  name: string;
  description: string;
  durationDays: number;
  targetConditions: string;
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function AdminChallenges() {
  const { toast } = useToast();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ChallengeForm>({
    name: "",
    description: "",
    durationDays: 7,
    targetConditions: "",
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${BASE}/api/admin/challenges`, { credentials: "include" });
        if (res.ok) setChallenges(await res.json());
      } catch {}
      setLoading(false);
    })();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/admin/challenges`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          durationDays: Number(form.durationDays),
          targetConditions: form.targetConditions.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (!res.ok) throw new Error("Failed to create challenge");
      const created: Challenge = await res.json();
      setChallenges((prev) => [...prev, created]);
      setShowForm(false);
      setForm({ name: "", description: "", durationDays: 7, targetConditions: "" });
      toast({ title: "Challenge created! AI will generate daily content when users access it." });
    } catch (err: any) {
      toast({ title: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this challenge? All user progress will be lost.")) return;
    try {
      await fetch(`${BASE}/api/admin/challenges/${id}`, { method: "DELETE", credentials: "include" });
      setChallenges((prev) => prev.filter((c) => c.id !== id));
      toast({ title: "Challenge deleted" });
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-serif">Challenges</h1>
          <p className="text-muted-foreground mt-1 text-sm">Daily content is AI-generated automatically when users access each day.</p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="w-4 h-4 mr-2" /> New Challenge
        </Button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleCreate} className="bg-background rounded-2xl p-6 w-full max-w-md space-y-4">
            <h2 className="text-xl font-serif">Create Challenge</h2>
            <div className="space-y-1">
              <label className="text-sm font-medium">Challenge Name</label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. 7-Day Glow Challenge"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What will users achieve?"
                rows={3}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Duration (days)</label>
              <Input
                type="number"
                min={1}
                max={90}
                value={form.durationDays}
                onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Target Skin Conditions (comma-separated)</label>
              <Input
                value={form.targetConditions}
                onChange={(e) => setForm({ ...form, targetConditions: e.target.value })}
                placeholder="acne, dryness, oily, hyperpigmentation"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Create Challenge
              </Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-muted rounded-2xl" />)}
        </div>
      ) : (
        <div className="space-y-4">
          {challenges.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No challenges yet. Create your first one!</p>
            </div>
          )}
          {challenges.map((c) => (
            <div key={c.id} className="bg-card border border-border rounded-2xl p-5 flex items-start gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-lg">{c.name}</h3>
                <p className="text-muted-foreground text-sm mt-0.5 line-clamp-2">{c.description}</p>
                <div className="flex gap-3 mt-3 flex-wrap">
                  <span className="flex items-center gap-1 text-xs bg-secondary px-2 py-1 rounded-full">
                    <Clock className="w-3 h-3" /> {c.durationDays} days
                  </span>
                  {c.targetConditions.map((t) => (
                    <span key={t} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full capitalize">{t}</span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => handleDelete(c.id)}
                className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
