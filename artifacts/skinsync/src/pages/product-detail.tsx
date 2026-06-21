import { useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetProduct,
  getGetProductQueryKey,
  useListProductReviews,
  getListProductReviewsQueryKey,
  useCreateProductReview,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Star, ShoppingCart, ArrowLeft, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type ReviewForm = { rating: number; comment: string };

export default function ProductDetail() {
  const params = useParams<{ id: string }>();
  const productId = parseInt(params.id ?? "0");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedRating, setSelectedRating] = useState(5);
  const [showReviewForm, setShowReviewForm] = useState(false);

  const { data: product, isLoading } = useGetProduct(productId, {
    query: { queryKey: getGetProductQueryKey(productId), enabled: !!productId },
  });

  const { data: reviews } = useListProductReviews(productId, {
    query: { queryKey: getListProductReviewsQueryKey(productId), enabled: !!productId },
  });

  const createReview = useCreateProductReview();

  const form = useForm<ReviewForm>({
    defaultValues: { rating: 5, comment: "" },
  });

  const onSubmitReview = (values: ReviewForm) => {
    createReview.mutate(
      { productId, data: { rating: selectedRating, comment: values.comment } },
      {
        onSuccess: () => {
          toast({ title: "Review submitted!" });
          setShowReviewForm(false);
          form.reset();
          queryClient.invalidateQueries({ queryKey: getListProductReviewsQueryKey(productId) });
        },
      },
    );
  };

  const handleOrder = () => {
    if (!product) return;
    const items = encodeURIComponent(JSON.stringify([{ productId: product.id, quantity: 1, productName: product.name, unitPrice: product.price }]));
    setLocation(`/orders/new?items=${items}`);
  };

  if (isLoading) {
    return (
      <div className="p-6 animate-pulse space-y-4">
        <div className="aspect-square bg-muted rounded-2xl" />
        <div className="h-8 w-2/3 bg-muted rounded" />
        <div className="h-4 w-full bg-muted rounded" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Product not found.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button
        data-testid="button-back"
        onClick={() => setLocation("/shop")}
        className="flex items-center gap-2 p-4 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {product.imageUrl && (
        <div className="aspect-square mx-4 rounded-2xl overflow-hidden bg-secondary">
          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-serif mb-2" data-testid="text-product-name">{product.name}</h1>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold text-primary" data-testid="text-product-price">
              ₦{parseFloat(String(product.price)).toLocaleString()}
            </span>
            {product.averageRating && (
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-primary text-primary" />
                <span className="text-sm text-muted-foreground">{product.averageRating} ({product.reviewCount})</span>
              </div>
            )}
          </div>
        </div>

        <p className="text-muted-foreground leading-relaxed">{product.description}</p>

        {product.skinConditions && product.skinConditions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {product.skinConditions.map((c) => (
              <span key={c} className="px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">{c}</span>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <Button
            data-testid="button-order-product"
            onClick={handleOrder}
            className="flex-1"
            disabled={!product.inStock}
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            {product.inStock ? "Order Now" : "Out of Stock"}
          </Button>
        </div>

        <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-serif">Reviews</h2>
            <Button
              data-testid="button-write-review"
              variant="outline"
              size="sm"
              onClick={() => setShowReviewForm(!showReviewForm)}
            >
              Write a Review
            </Button>
          </div>

          {showReviewForm && (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmitReview)} className="space-y-4 mb-6 bg-card border border-border rounded-2xl p-4">
                <div>
                  <p className="text-sm font-medium mb-2">Rating</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        data-testid={`button-rating-${n}`}
                        onClick={() => setSelectedRating(n)}
                      >
                        <Star className={`w-6 h-6 ${n <= selectedRating ? "fill-primary text-primary" : "text-muted-foreground"}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <FormField
                  control={form.control}
                  name="comment"
                  rules={{ required: "Please write a comment" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Review</FormLabel>
                      <FormControl>
                        <Textarea data-testid="input-review-comment" {...field} rows={3} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={createReview.isPending} data-testid="button-submit-review">
                  {createReview.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Submit Review
                </Button>
              </form>
            </Form>
          )}

          {(!reviews || reviews.length === 0) ? (
            <p className="text-muted-foreground text-sm text-center py-6">No reviews yet. Be the first!</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} data-testid={`review-${review.id}`} className="bg-card border border-border rounded-2xl p-4">
                  <div className="flex justify-between items-start mb-2">
                    <p className="font-medium">{review.userName}</p>
                    <div className="flex gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < review.rating ? "fill-primary text-primary" : "text-muted"}`} />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{review.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
