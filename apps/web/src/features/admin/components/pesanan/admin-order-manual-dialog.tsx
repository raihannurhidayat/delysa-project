import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import {
  MANUAL_ORDER_FORM_SCHEMA,
  type ManualOrderFormValues,
} from "../../lib/pesanan/manual-order";

const EMPTY_ITEM = { slug: "", name: "", qty: 1, price: 0 };

const DEFAULT_VALUES: ManualOrderFormValues = {
  items: [{ ...EMPTY_ITEM }],
  recipientName: "",
  recipientPhone: "",
  shippingAddress: "",
  customNote: "",
};

/**
 * Dialog "Buat Pesanan Manual": form multi-item + alamat kirim, tervalidasi Zod.
 * Pola `product-form-dialog.tsx` (RHF + zodResolver).
 */
export function AdminOrderManualDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  onSubmit(values: ManualOrderFormValues): void;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ManualOrderFormValues>({
    resolver: zodResolver(MANUAL_ORDER_FORM_SCHEMA),
    defaultValues: DEFAULT_VALUES,
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  function handleClose(next: boolean) {
    if (!next) {
      reset(DEFAULT_VALUES);
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="flex max-h-[calc(100svh-3rem)] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Buat Pesanan Manual</DialogTitle>
          <DialogDescription>
            Catat pesanan cabang/WA dengan satu atau beberapa item. Pembayaran
            transfer manual BCA, status awal menunggu pembayaran.
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={handleSubmit((values) => {
            onSubmit(values);
            reset(DEFAULT_VALUES);
          })}
          noValidate
        >
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#1A1A1A]">
                  Item Pesanan ({fields.length})
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ ...EMPTY_ITEM })}
                  className="h-8 rounded-lg border-[#E5E7EB] bg-white text-xs"
                >
                  <Plus size={13} aria-hidden="true" className="mr-1" />
                  Tambah Item
                </Button>
              </div>

              <div className="mt-3 space-y-3">
                {fields.map((field, index) => {
                  const itemErrors = errors.items?.[index];
                  return (
                    <div
                      key={field.id}
                      className="rounded-lg border border-[#E5E7EB] bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold text-[#57534E]">
                          Item {index + 1}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Hapus item ${index + 1}`}
                          disabled={fields.length === 1}
                          onClick={() => remove(index)}
                          className="text-[#B91C1C] hover:bg-[#FEF2F2] disabled:text-[#9CA3AF]"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </Button>
                      </div>

                      <Field data-invalid={itemErrors?.name ? "true" : undefined}>
                        <FieldLabel htmlFor={`manual-item-name-${index}`}>
                          Nama Produk {index + 1}
                        </FieldLabel>
                        <Input
                          id={`manual-item-name-${index}`}
                          placeholder="cth. Buket Mawar Wisuda"
                          aria-invalid={itemErrors?.name ? "true" : undefined}
                          {...register(`items.${index}.name`)}
                        />
                        <FieldError errors={[itemErrors?.name]} />
                      </Field>

                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        <Field
                          data-invalid={itemErrors?.qty ? "true" : undefined}
                        >
                          <FieldLabel htmlFor={`manual-item-qty-${index}`}>
                            Jumlah {index + 1}
                          </FieldLabel>
                          <Input
                            id={`manual-item-qty-${index}`}
                            type="number"
                            min={1}
                            aria-invalid={
                              itemErrors?.qty ? "true" : undefined
                            }
                            {...register(`items.${index}.qty`)}
                          />
                          <FieldError errors={[itemErrors?.qty]} />
                        </Field>

                        <Field
                          data-invalid={itemErrors?.price ? "true" : undefined}
                        >
                          <FieldLabel htmlFor={`manual-item-price-${index}`}>
                            Harga (Rp) {index + 1}
                          </FieldLabel>
                          <Input
                            id={`manual-item-price-${index}`}
                            type="number"
                            min={0}
                            step={1000}
                            aria-invalid={
                              itemErrors?.price ? "true" : undefined
                            }
                            {...register(`items.${index}.price`)}
                          />
                          <FieldError errors={[itemErrors?.price]} />
                        </Field>
                      </div>
                    </div>
                  );
                })}
              </div>
              <FieldError errors={[errors.items?.root]} />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Field data-invalid={errors.recipientName ? "true" : undefined}>
                <FieldLabel htmlFor="manual-recipient-name">
                  Nama Penerima
                </FieldLabel>
                <Input
                  id="manual-recipient-name"
                  placeholder="cth. Amelia Lestari"
                  aria-invalid={errors.recipientName ? "true" : undefined}
                  {...register("recipientName")}
                />
                <FieldError errors={[errors.recipientName]} />
              </Field>

              <Field data-invalid={errors.recipientPhone ? "true" : undefined}>
                <FieldLabel htmlFor="manual-recipient-phone">
                  Nomor WhatsApp
                </FieldLabel>
                <Input
                  id="manual-recipient-phone"
                  type="tel"
                  placeholder="cth. 0812-3456-7890"
                  aria-invalid={errors.recipientPhone ? "true" : undefined}
                  {...register("recipientPhone")}
                />
                <FieldError errors={[errors.recipientPhone]} />
              </Field>
            </div>

            <Field data-invalid={errors.shippingAddress ? "true" : undefined}>
              <FieldLabel htmlFor="manual-shipping-address">
                Alamat Pengiriman
              </FieldLabel>
              <Textarea
                id="manual-shipping-address"
                rows={2}
                placeholder="Jalan, nomor rumah, kota…"
                aria-invalid={errors.shippingAddress ? "true" : undefined}
                {...register("shippingAddress")}
              />
              <FieldError errors={[errors.shippingAddress]} />
            </Field>

            <Field data-invalid={errors.customNote ? "true" : undefined}>
              <FieldLabel htmlFor="manual-custom-note">
                Catatan (opsional)
              </FieldLabel>
              <Textarea
                id="manual-custom-note"
                rows={2}
                placeholder="cth. tulis nama wisudawan di pita…"
                {...register("customNote")}
              />
              <FieldError errors={[errors.customNote]} />
            </Field>
          </div>

          <DialogFooter className="mt-4 flex shrink-0 flex-row gap-2 border-t border-[#F1F2F4] pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
              className="flex-1 rounded-lg"
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="flex-1 rounded-lg bg-[#BE185D] text-white hover:bg-[#9D174D]"
            >
              Simpan Pesanan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
