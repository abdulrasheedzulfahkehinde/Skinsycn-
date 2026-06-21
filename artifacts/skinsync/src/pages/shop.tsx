import { useListProducts, getListProductsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Star } from "lucide-react";

export default function Shop() {
  const { data: products, isLoading } = useListProducts(undefined, {
    query: { queryKey: getListProductsQueryKey() }
  });

  if (isLoading) {
    return <div className="p-6">Loading products...</div>;
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-serif mb-2">Lola Skincare</h1>
        <p className="text-muted-foreground">Natural, effective, formulated for your skin.</p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {products?.map((product) => (
          <Link key={product.id} href={`/shop/${product.id}`} className="group block">
            <div className="bg-card border border-border rounded-2xl overflow-hidden hover-elevate transition-all h-full flex flex-col">
              <div className="aspect-square bg-secondary relative overflow-hidden">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">No Image</div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-1">
                <h2 className="font-medium text-sm md:text-base mb-1 line-clamp-2">{product.name}</h2>
                <div className="flex items-center gap-1 mb-2">
                  <Star className="w-3 h-3 fill-primary text-primary" />
                  <span className="text-xs text-muted-foreground">{product.averageRating || "New"}</span>
                </div>
                <div className="mt-auto pt-2 flex items-center justify-between">
                  <span className="font-bold text-primary">₦{product.price.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}