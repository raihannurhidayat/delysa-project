import { useSyncExternalStore } from "react";
import { useEffect } from "react";
import {
  getStoreContact,
  setStoreContact,
  subscribeStoreContact,
} from "~/features/shop/lib/store-contact";
import { useStoreSettings } from "~/features/shop/hooks/use-shop-queries";

export function useStoreContact() {
  const contact = useSyncExternalStore(
    subscribeStoreContact,
    getStoreContact,
    getStoreContact,
  );
  const query = useStoreSettings();

  useEffect(() => {
    if (query.data) {
      setStoreContact(query.data);
    }
  }, [query.data]);

  return { ...contact, isLoading: query.isLoading };
}
