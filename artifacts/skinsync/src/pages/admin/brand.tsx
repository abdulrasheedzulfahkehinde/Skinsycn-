import { useState, useEffect } from "react";
import { Save, Loader2, Instagram, Twitter, Facebook, MessageSquare, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type BrandInfo = {
  founderStory: string | null;
  socialHandles: Record<string, string>;
  storeAddress: string | null;
};

async function fetchBrandInfo(): Promise<BrandInfo> {
  const res = await fetch("/api/brand/info", { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json() as Promise<BrandInfo>;
}

async function saveBrandInfo(data: BrandInfo): Promise<void> {
  const res = await fetch("/api/brand/info", {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save");
}

export default function AdminBrand() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [founderStory, setFounderStory] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [social, setSocial] = useState({ instagram: "", twitter: "", facebook: "", whatsapp: "" });

  useEffect(() => {
    fetchBrandInfo()
      .then((info) => {
        setFounderStory(info.founderStory ?? "");
        setStoreAddress(info.storeAddress ?? "");
        setSocial({
          instagram: info.socialHandles?.instagram ?? "",
          twitter: info.socialHandles?.twitter ?? "",
          facebook: info.socialHandles?.facebook ?? "",
          whatsapp: info.socialHandles?.whatsapp ?? "",
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveBrandInfo({ founderStory, socialHandles: social, storeAddress });
      toast({ title: "Brand info saved successfully!" });
    } catch {
      toast({ title: "Failed to save. Please try again.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 flex justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  }

  const socialFields = [
    { key: "instagram", label: "Instagram", icon: Instagram, placeholder: "@lolanaturalskincare" },
    { key: "twitter", label: "Twitter / X", icon: Twitter, placeholder: "@lolanaturalskin" },
    { key: "facebook", label: "Facebook", icon: Facebook, placeholder: "Lola Natural Skincare" },
    { key: "whatsapp", label: "WhatsApp", icon: MessageSquare, placeholder: "+234 800 000 0000" },
  ];

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-serif">Lola Brand Info</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage the public Lola Natural Skincare brand page content.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-full font-medium text-sm disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </button>
      </div>

      {/* Founder Story */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
        <h2 className="text-lg font-serif">Founder's Story</h2>
        <p className="text-xs text-muted-foreground">This appears on the public Lola brand page under "Our Story".</p>
        <textarea
          value={founderStory}
          onChange={(e) => setFounderStory(e.target.value)}
          rows={8}
          placeholder="Share the story behind Lola Natural Skincare — who founded it, the inspiration, and the mission..."
          className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>

      {/* Social Media */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-serif">Social Media Handles</h2>
        <p className="text-xs text-muted-foreground">These appear as links on the public Lola brand page.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {socialFields.map(({ key, label, icon: Icon, placeholder }) => (
            <div key={key} className="space-y-1.5">
              <label className="text-sm font-medium flex items-center gap-2">
                <Icon className="w-4 h-4 text-muted-foreground" />
                {label}
              </label>
              <input
                type="text"
                value={social[key as keyof typeof social]}
                onChange={(e) => setSocial((s) => ({ ...s, [key]: e.target.value }))}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Store Address */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
        <h2 className="text-lg font-serif flex items-center gap-2">
          <MapPin className="w-5 h-5 text-primary" /> Physical Store Address
        </h2>
        <p className="text-xs text-muted-foreground">Full address shown on the brand page and store locator.</p>
        <textarea
          value={storeAddress}
          onChange={(e) => setStoreAddress(e.target.value)}
          rows={4}
          placeholder={`e.g.\nLola Natural Skincare\n12 Adeola Odeku Street, Victoria Island\nLagos, Nigeria`}
          className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>
    </div>
  );
}
