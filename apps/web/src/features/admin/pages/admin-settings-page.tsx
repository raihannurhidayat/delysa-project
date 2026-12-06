import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { toast } from "~/components/ui/toast";
import {
  getStoreSettings,
  updateStoreSettings,
} from "~/features/shop/api/endpoints";
import { storeSettingsQueries } from "~/features/shop/api/query-keys";
import { setStoreContact } from "~/features/shop/lib/store-contact";

function formatDisplay(number: string): string {
  const digits = number.replace(/\D+/g, "");
  const local = digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
  if (local.length <= 4) return local;
  const head = local.slice(0, 4);
  const tail = local.slice(4).match(/.{1,4}/g) ?? [];
  return [head, ...tail].join("-");
}

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: storeSettingsQueries.detail(),
    queryFn: ({ signal }) => getStoreSettings(signal),
  });
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [whatsappDisplay, setWhatsappDisplay] = useState("");

  useEffect(() => {
    if (settingsQuery.data) {
      setWhatsappNumber(settingsQuery.data.whatsappNumber);
      setWhatsappDisplay(settingsQuery.data.whatsappDisplay);
      setStoreContact(settingsQuery.data);
    }
  }, [settingsQuery.data]);

  const mutation = useMutation({
    mutationFn: (input: { whatsappNumber: string; whatsappDisplay?: string }) =>
      updateStoreSettings(input),
    onSuccess: (data) => {
      setStoreContact(data);
      queryClient.setQueryData(storeSettingsQueries.detail(), data);
      void queryClient.invalidateQueries({
        queryKey: storeSettingsQueries.all,
      });
      toast.add({ title: "Pengaturan disimpan", type: "success" });
    },
    onError: (error) => {
      toast.add({
        title:
          error instanceof Error ? error.message : "Gagal menyimpan pengaturan",
        type: "error",
      });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1917]">
          Pengaturan Toko
        </h1>
        <p className="mt-1 text-sm text-[#57534E]">
          Atur nomor WhatsApp admin yang dipakai di landing page, checkout, dan
          pesan pesanan.
        </p>
      </div>

      <Card className="max-w-2xl border-[#EAE2DE]">
        <CardHeader>
          <CardTitle>Kontak WhatsApp Admin</CardTitle>
          <CardDescription>
            Nomor ini akan digunakan untuk CTA WhatsApp di frontend dan proses
            konfirmasi pesanan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate({
                whatsappNumber: whatsappNumber.replace(/\D+/g, ""),
                whatsappDisplay:
                  whatsappDisplay.trim() || formatDisplay(whatsappNumber),
              });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="whatsappNumber">
                Nomor WhatsApp (format internasional)
              </Label>
              <Input
                id="whatsappNumber"
                inputMode="numeric"
                placeholder="6287836681213"
                value={whatsappNumber}
                onChange={(e) => {
                  const next = e.target.value.replace(/[^0-9]/g, "");
                  setWhatsappNumber(next);
                  if (
                    !whatsappDisplay ||
                    whatsappDisplay === formatDisplay(whatsappNumber)
                  ) {
                    setWhatsappDisplay(formatDisplay(next));
                  }
                }}
                required
              />
              <p className="text-xs text-[#57534E]">
                Gunakan angka saja, contoh: 6287836681213.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="whatsappDisplay">Tampilan Nomor</Label>
              <Input
                id="whatsappDisplay"
                placeholder="0878-3668-1213"
                value={whatsappDisplay}
                onChange={(e) => setWhatsappDisplay(e.target.value)}
              />
              <p className="text-xs text-[#57534E]">
                Ditampilkan ke pelanggan di footer/CTA.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                type="submit"
                disabled={mutation.isPending || settingsQuery.isLoading}
              >
                {mutation.isPending ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Save className="mr-2 size-4" />
                )}
                Simpan Pengaturan
              </Button>
              {settingsQuery.isLoading ? (
                <span className="text-sm text-[#57534E]">Memuat...</span>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
