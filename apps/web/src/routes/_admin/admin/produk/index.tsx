import { useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "~/components/ui/toast";
import {
  formatAdminProductError,
  getAdminProducts,
  refreshAdminProductsFromApi,
  removeAdminProduct,
  setAdminProducts,
  subscribeAdminProducts,
} from "~/features/admin/lib/products/product-store";
import { AdminProductsPage } from "~/features/admin/pages/admin-products-page";
import { productQueries } from "~/features/shop/api/query-keys";

export const Route = createFileRoute("/_admin/admin/produk/")({
  head: () => ({
    meta: [{ title: "Produk — Admin Delysa Florist" }],
  }),
  component: AdminProductsRoute,
});

function AdminProductsRoute() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const products = useSyncExternalStore(
    subscribeAdminProducts,
    getAdminProducts,
    getAdminProducts,
  );

  useEffect(() => {
    void refreshAdminProductsFromApi();
  }, []);

  return (
    <AdminProductsPage
      key={products.length === 0 ? "loading" : "ready"}
      initialProducts={products}
      onProductsChange={setAdminProducts}
      onDeleteProduct={async (product) => {
        try {
          await removeAdminProduct(product.id);
          void queryClient.invalidateQueries({ queryKey: productQueries.all });
          toast.add({
            title: `Produk "${product.name}" berhasil dihapus.`,
            type: "success",
          });
        } catch (error) {
          const errorMessage = formatAdminProductError(
            error,
            "Gagal menghapus produk dari server.",
          );
          toast.add({
            title: "Gagal menghapus produk",
            description: errorMessage,
            type: "error",
          });
          throw error;
        }
      }}
      onAddProduct={() => void navigate({ to: "/admin/produk/tambah" })}
      onEditProduct={(product) =>
        void navigate({
          to: "/admin/produk/$productId",
          params: { productId: String(product.id) },
        })
      }
    />
  );
}
