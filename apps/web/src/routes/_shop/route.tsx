import { createFileRoute, Outlet } from "@tanstack/react-router";
import { PromoTopBar } from "~/features/shop/components/storefront/promo-top-bar";
import { ShopFooter } from "~/features/shop/components/storefront/shop-footer";
import { ShopHeader } from "~/features/shop/components/storefront/shop-header";
import { Toaster } from "~/components/ui/toast";
import { useStoreContact } from "~/features/shop/hooks/use-store-contact";

export const Route = createFileRoute("/_shop")({
  component: ShopLayout,
});

function ShopLayout() {
  useStoreContact();
  return (
    <Toaster>
      <div className="delysa-glass-canvas min-h-dvh">
        <PromoTopBar />
        <ShopHeader />
        <Outlet />
        <ShopFooter />
      </div>
    </Toaster>
  );
}
