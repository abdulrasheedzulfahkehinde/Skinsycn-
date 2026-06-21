import { useLocation } from "wouter";
import { useCreateOrder, useListProducts, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type CheckoutForm = {
  shippingName: string;
  shippingAddress: string;
  shippingPhone: string;
};

export default function Checkout() {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createOrder = useCreateOrder();

  const { data: products } = useListProducts(undefined, {
    query: { queryKey: getListProductsQueryKey() },
  });

  const searchParams = new URLSearchParams(location.split("?")[1] ?? "");
  const itemsParam = searchParams.get("items");
  let cartItems: Array<{ productId: number; quantity: number; productName: string; unitPrice: number }> = [];
  try {
    cartItems = itemsParam ? JSON.parse(decodeURIComponent(itemsParam)) : [];
  } catch {}

  const total = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const form = useForm<CheckoutForm>({
    defaultValues: { shippingName: "", shippingAddress: "", shippingPhone: "" },
  });

  const onSubmit = (values: CheckoutForm) => {
    createOrder.mutate(
      {
        data: {
          items: cartItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          ...values,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Order placed successfully!" });
          setLocation("/orders");
        },
        onError: () => {
          toast({ title: "Failed to place order", variant: "destructive" });
        },
      },
    );
  };

  return (
    <div className="p-6 max-w-md mx-auto">
      <h1 className="text-3xl font-serif mb-8">Checkout</h1>

      <div className="bg-card border border-border rounded-2xl p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <ShoppingBag className="w-4 h-4 text-primary" />
          <h2 className="font-semibold">Order Summary</h2>
        </div>
        {cartItems.length === 0 ? (
          <p className="text-muted-foreground text-sm">No items in cart.</p>
        ) : (
          <div className="space-y-2">
            {cartItems.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span>{item.productName} × {item.quantity}</span>
                <span className="font-medium">₦{(item.unitPrice * item.quantity).toLocaleString()}</span>
              </div>
            ))}
            <div className="flex justify-between pt-3 border-t border-border font-bold">
              <span>Total</span>
              <span className="text-primary">₦{total.toLocaleString()}</span>
            </div>
          </div>
        )}
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="shippingName"
            rules={{ required: "Full name is required" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input data-testid="input-shipping-name" placeholder="Amaka Okonkwo" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="shippingAddress"
            rules={{ required: "Delivery address is required" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Delivery Address</FormLabel>
                <FormControl>
                  <Input data-testid="input-shipping-address" placeholder="123 Lekki Phase 1, Lagos" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="shippingPhone"
            rules={{ required: "Phone number is required" }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number</FormLabel>
                <FormControl>
                  <Input data-testid="input-shipping-phone" placeholder="08012345678" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button
            type="submit"
            className="w-full"
            disabled={createOrder.isPending || cartItems.length === 0}
            data-testid="button-place-order"
          >
            {createOrder.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Place Order
          </Button>
        </form>
      </Form>
    </div>
  );
}
