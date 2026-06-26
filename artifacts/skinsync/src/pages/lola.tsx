import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Instagram, Twitter, Facebook, MessageSquare, MapPin, Star, Leaf, ArrowRight, ShoppingBag } from "lucide-react";

type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  skinConditions: string[];
  averageRating: number | null;
  reviewCount: number;
  inStock: boolean;
};

type BrandInfo = {
  founderStory: string | null;
  socialHandles: Record<string, string>;
  storeAddress: string | null;
};

const socialIcons: Record<string, React.ElementType> = {
  instagram: Instagram,
  twitter: Twitter,
  facebook: Facebook,
  whatsapp: MessageSquare,
};

const socialLabels: Record<string, string> = {
  instagram: "Instagram",
  twitter: "Twitter / X",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
};

export default function LolaPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [brandInfo, setBrandInfo] = useState<BrandInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/products", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/brand/info", { credentials: "include" }).then((r) => r.json()),
    ])
      .then(([productsData, brandData]) => {
        setProducts(
          (productsData as { products?: Product[] }).products ??
          (Array.isArray(productsData) ? productsData : [])
        );
        setBrandInfo(brandData as BrandInfo);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const socialEntries = Object.entries(brandInfo?.socialHandles ?? {}).filter(([, v]) => v);

  return (
    <div className="min-h-[100dvh] bg-white text-[#1a2e1a] font-sans">

      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur border-b border-[#d0e8d0] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Leaf className="w-5 h-5 text-[#2e7d32]" />
          <span className="text-xl font-serif text-[#2e7d32] font-semibold">Lola Natural Skincare</span>
        </div>
        <Link href="/shop" className="flex items-center gap-2 px-4 py-2 bg-[#2e7d32] text-white rounded-full text-sm font-medium hover:bg-[#1b5e20] transition-colors">
          <ShoppingBag className="w-4 h-4" /> Shop Now
        </Link>
      </nav>

      {/* Hero */}
      <section className="bg-gradient-to-br from-[#e8f5e9] to-[#f1f8e9] py-20 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white text-[#2e7d32] text-xs font-semibold px-4 py-1.5 rounded-full border border-[#a5d6a7] mb-6">
            🌿 100% Natural · Made in Nigeria · Skin You'll Love
          </div>
          <h1 className="text-5xl md:text-6xl font-serif text-[#1a2e1a] mb-5 leading-tight">
            Glow Naturally,<br />Live Confidently.
          </h1>
          <p className="text-[#4a6741] text-lg mb-8 leading-relaxed">
            Lola Natural Skincare crafts gentle, effective skincare from nature's finest ingredients — designed specifically for African skin tones and conditions.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/shop" className="px-8 py-3.5 bg-[#2e7d32] text-white rounded-full font-semibold hover:bg-[#1b5e20] transition-colors">
              Shop Products
            </Link>
            <a href="#story" className="px-8 py-3.5 border-2 border-[#2e7d32] text-[#2e7d32] rounded-full font-semibold hover:bg-[#e8f5e9] transition-colors">
              Our Story
            </a>
          </div>
        </div>
      </section>

      {/* Why Lola */}
      <section className="py-16 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-serif text-center text-[#1a2e1a] mb-12">Why Lola Natural Skincare?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { emoji: "🌿", title: "All-Natural Ingredients", desc: "No harsh chemicals. Every product uses plant-based, skin-safe ingredients trusted for generations." },
              { emoji: "🧪", title: "Scientifically Formulated", desc: "Our formulas are tested and designed to address common African skin concerns — hyperpigmentation, uneven tone, acne, and dryness." },
              { emoji: "🤝", title: "Made With Love", desc: "Founded by a Nigerian woman for Nigerian women. Every bottle carries purpose, passion, and pride." },
            ].map((item, i) => (
              <div key={i} className="text-center p-6 bg-[#f9fdf9] rounded-2xl border border-[#d0e8d0]">
                <div className="text-4xl mb-4">{item.emoji}</div>
                <h3 className="font-semibold text-[#1a2e1a] text-lg mb-2">{item.title}</h3>
                <p className="text-[#4a6741] text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="py-16 px-6 bg-[#f0faf0]">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-3xl font-serif text-[#1a2e1a]">Our Products</h2>
            <Link href="/shop" className="flex items-center gap-1.5 text-[#2e7d32] text-sm font-medium hover:underline">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => <div key={i} className="h-60 bg-[#e8f5e9] rounded-2xl animate-pulse" />)}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-[#d0e8d0]">
              <Leaf className="w-10 h-10 text-[#a5d6a7] mx-auto mb-3" />
              <p className="text-[#4a6741] font-medium">Products coming soon.</p>
              <p className="text-sm text-[#7a9a7a] mt-1">Check back after the admin adds products.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {products.slice(0, 6).map((p) => (
                <Link key={p.id} href={`/shop/${p.id}`} className="bg-white rounded-2xl border border-[#d0e8d0] overflow-hidden hover:shadow-lg transition-shadow group">
                  <div className="aspect-square bg-[#f0faf0] overflow-hidden">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Leaf className="w-10 h-10 text-[#a5d6a7]" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-[#1a2e1a] text-sm mb-1">{p.name}</h3>
                    {p.averageRating && (
                      <div className="flex items-center gap-1 mb-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span className="text-xs text-[#4a6741]">{p.averageRating.toFixed(1)} ({p.reviewCount})</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[#2e7d32] font-bold">₦{Number(p.price).toLocaleString()}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${p.inStock ? "bg-[#e8f5e9] text-[#2e7d32]" : "bg-red-50 text-red-500"}`}>
                        {p.inStock ? "In stock" : "Sold out"}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Founder Story */}
      <section id="story" className="py-16 px-6 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-10 bg-[#2e7d32] rounded-full" />
            <h2 className="text-3xl font-serif text-[#1a2e1a]">Our Story</h2>
          </div>
          {brandInfo?.founderStory ? (
            <div className="bg-[#f9fdf9] border border-[#d0e8d0] rounded-2xl p-8">
              <p className="text-[#4a6741] leading-relaxed whitespace-pre-line text-base">{brandInfo.founderStory}</p>
            </div>
          ) : (
            <div className="bg-[#f9fdf9] border border-dashed border-[#a5d6a7] rounded-2xl p-8 text-center">
              <p className="text-[#7a9a7a] italic">The founder's story will appear here once added by the admin.</p>
            </div>
          )}
        </div>
      </section>

      {/* Reviews */}
      <section className="py-16 px-6 bg-[#f0faf0]">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-serif text-center text-[#1a2e1a] mb-10">What Our Customers Say</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: "Adaeze O.", text: "My hyperpigmentation has improved so much in 3 weeks! I finally found something that works for my melanin-rich skin.", rating: 5 },
              { name: "Fatimah B.", text: "I love that it's all-natural. My skin feels so soft and glowy without any harsh reactions. Absolutely love it!", rating: 5 },
              { name: "Chisom N.", text: "The AI recommendation sent me straight to the glow serum and it's been a game-changer. 10/10 would recommend.", rating: 5 },
            ].map((r, i) => (
              <div key={i} className="bg-white rounded-2xl border border-[#d0e8d0] p-6">
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: r.rating }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-[#1a2e1a] text-sm leading-relaxed mb-4">"{r.text}"</p>
                <p className="text-[#4a6741] text-xs font-semibold">— {r.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Location */}
      <section className="py-16 px-6 bg-white">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-serif text-center text-[#1a2e1a] mb-10">Find Us</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Map placeholder */}
            <div className="aspect-video bg-[#f0faf0] rounded-2xl border border-[#d0e8d0] overflow-hidden relative flex items-center justify-center">
              <div className="text-center">
                <MapPin className="w-10 h-10 text-[#2e7d32] mx-auto mb-2" />
                <p className="text-[#4a6741] text-sm font-medium">Map loading…</p>
                <p className="text-[#7a9a7a] text-xs mt-1">Google Maps integration available</p>
              </div>
              <div className="absolute inset-0 opacity-10">
                <div className="grid grid-cols-8 grid-rows-6 h-full w-full">
                  {Array.from({ length: 48 }).map((_, i) => (
                    <div key={i} className="border border-[#2e7d32]" />
                  ))}
                </div>
              </div>
            </div>

            {/* Address & socials */}
            <div className="space-y-5">
              <div className="bg-[#f9fdf9] border border-[#d0e8d0] rounded-2xl p-5">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#2e7d32] mt-0.5 flex-none" />
                  <div>
                    <h3 className="font-semibold text-[#1a2e1a] mb-1">Store Address</h3>
                    {brandInfo?.storeAddress ? (
                      <p className="text-[#4a6741] text-sm leading-relaxed whitespace-pre-line">{brandInfo.storeAddress}</p>
                    ) : (
                      <p className="text-[#7a9a7a] text-sm italic">Address will be added by the admin.</p>
                    )}
                  </div>
                </div>
              </div>

              {socialEntries.length > 0 && (
                <div className="bg-[#f9fdf9] border border-[#d0e8d0] rounded-2xl p-5">
                  <h3 className="font-semibold text-[#1a2e1a] mb-3">Follow Us</h3>
                  <div className="space-y-2">
                    {socialEntries.map(([platform, handle]) => {
                      const Icon = socialIcons[platform] ?? Leaf;
                      return (
                        <div key={platform} className="flex items-center gap-3 text-sm">
                          <Icon className="w-4 h-4 text-[#2e7d32]" />
                          <span className="text-[#4a6741] font-medium">{socialLabels[platform] ?? platform}:</span>
                          <span className="text-[#1a2e1a]">{handle}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1a2e1a] text-white py-10 px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <Leaf className="w-5 h-5 text-[#81c784]" />
          <span className="font-serif text-xl text-[#81c784]">Lola Natural Skincare</span>
        </div>
        <p className="text-[#7a9a7a] text-sm">Natural beauty, African roots, global glow.</p>
        <p className="text-[#4a6741] text-xs mt-4">© {new Date().getFullYear()} Lola Natural Skincare. All rights reserved.</p>
      </footer>
    </div>
  );
}
