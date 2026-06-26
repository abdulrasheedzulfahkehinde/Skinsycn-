import { useState } from "react";
import {
  useAdminListProducts,
  getAdminListProductsQueryKey,
  useAdminCreateProduct,
  useAdminUpdateProduct,
  useAdminDeleteProduct,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, Loader2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ImageUploadField } from "@/components/ImageUploadField";

type ProductForm = {
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  stockLevel: number;
  skinConditions: string;
};

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const { data: products, isLoading } = useAdminListProducts({
    query: { queryKey: getAdminListProductsQueryKey() },
  });

  const createProduct = useAdminCreateProduct();
  const updateProduct = useAdminUpdateProduct();
  const deleteProduct = useAdminDeleteProduct();

  const form = useForm<ProductForm>({
    defaultValues: { name: "", description: "", price: 0, imageUrl: "", stockLevel: 0, skinConditions: "" },
  });

  const openCreate = () => {
    form.reset({ name: "", description: "", price: 0, imageUrl: "", stockLevel: 0, skinConditions: "" });
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (p: NonNullable<typeof products>[0]) => {
    form.reset({
      name: p.name,
      description: p.description,
      price: p.price,
      imageUrl: p.imageUrl ?? "",
      stockLevel: p.stockLevel,
      skinConditions: (p.skinConditions as string[]).join(", "),
    });
    setEditingId(p.id);
    setShowForm(true);
  };

  const onSubmit = (values: ProductForm) => {
    const data = {
      ...values,
      price: Number(values.price),
      stockLevel: Number(values.stockLevel),
      skinConditions: values.skinConditions.split(",").map((s) => s.trim()).filter(Boolean),
      inStock: Number(values.stockLevel) > 0,
    };

    if (editingId) {
      updateProduct.mutate(
        { productId: editingId, data },
        {
          onSuccess: () => {
            toast({ title: "Product updated" });
            setShowForm(false);
            queryClient.invalidateQueries({ queryKey: getAdminListProductsQueryKey() });
          },
        },
      );
    } else {
      createProduct.mutate(
        { data },
        {
          onSuccess: () => {
            toast({ title: "Product created" });
            setShowForm(false);
            queryClient.invalidateQueries({ queryKey: getAdminListProductsQueryKey() });
          },
        },
      );
    }
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this product?")) return;
    deleteProduct.mutate(
      { productId: id },
      {
        onSuccess: () => {
          toast({ title: "Product deleted" });
          queryClient.invalidateQueries({ queryKey: getAdminListProductsQueryKey() });
        },
      },
    );
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-serif">Products</h1>
        <Button data-testid="button-add-product" onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" /> Add Product
        </Button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-serif">{editingId ? "Edit Product" : "New Product"}</h2>
              <button data-testid="button-close-form" onClick={() => setShowForm(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" rules={{ required: "Name is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl><Input data-testid="input-product-name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                <FormField control={form.control} name="description" rules={{ required: "Description is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl><Textarea data-testid="input-product-description" {...field} rows={3} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                <FormField control={form.control} name="price" rules={{ required: "Price is required" }}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price (₦)</FormLabel>
                      <FormControl><Input data-testid="input-product-price" type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                <FormField control={form.control} name="stockLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stock Level</FormLabel>
                      <FormControl><Input data-testid="input-product-stock" type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                <FormField control={form.control} name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Image</FormLabel>
                      <FormControl>
                        <ImageUploadField value={field.value ?? ""} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                <FormField control={form.control} name="skinConditions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Skin Conditions (comma-separated)</FormLabel>
                      <FormControl><Input data-testid="input-product-conditions" placeholder="acne, dryness, oily" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                <Button type="submit" className="w-full" disabled={createProduct.isPending || updateProduct.isPending} data-testid="button-save-product">
                  {(createProduct.isPending || updateProduct.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingId ? "Update Product" : "Create Product"}
                </Button>
              </form>
            </Form>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-muted rounded-xl" />)}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left p-4 font-medium">Product</th>
                <th className="text-left p-4 font-medium">Price</th>
                <th className="text-left p-4 font-medium">Stock</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody>
              {products?.map((p) => (
                <tr key={p.id} data-testid={`row-product-${p.id}`} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      {p.imageUrl && <img src={p.imageUrl} alt={p.name} className="w-10 h-10 rounded-lg object-cover" />}
                      <span className="font-medium">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-primary font-bold">₦{p.price.toLocaleString()}</td>
                  <td className="p-4">{p.stockLevel}</td>
                  <td className="p-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${p.inStock ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                      {p.inStock ? "In Stock" : "Out of Stock"}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2 justify-end">
                      <button data-testid={`button-edit-product-${p.id}`} onClick={() => openEdit(p)} className="p-1.5 hover:bg-muted rounded-lg">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button data-testid={`button-delete-product-${p.id}`} onClick={() => handleDelete(p.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
