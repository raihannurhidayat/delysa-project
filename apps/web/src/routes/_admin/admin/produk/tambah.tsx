import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { roleHome } from "~/features/auth/lib/role-home";
import { AdminProductCreatePage } from "~/features/admin/pages/admin-product-create-page";
import { productQueries } from "~/features/shop/api/query-keys";

export const Route = createFileRoute("/_admin/admin/produk/tambah")({
  beforeLoad: ({ context }) => {
    if (context.user.role !== "admin") {
      throw redirect({ to: roleHome(context.user.role) });
    }
  },
  head: () => ({
    meta: [{ title: "Tambah Produk Baru — Admin Delysa Florist" }],
  }),
  component: AdminProductCreateRoute,
});

function AdminProductCreateRoute() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return (
    <AdminProductCreatePage
      onSuccess={() => {
        void queryClient.invalidateQueries({ queryKey: productQueries.all });
        void navigate({ to: "/admin/produk" });
      }}
      onCancel={() => void navigate({ to: "/admin/produk" })}
    />
  );
}
