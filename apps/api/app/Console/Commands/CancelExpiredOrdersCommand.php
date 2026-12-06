<?php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\RealtimeEvent;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CancelExpiredOrdersCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:cancel-expired-orders';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Batalkan draft WhatsApp dan pesanan pending_payment yang melewati batas waktu.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $now = now();
        $expiredOrders = Order::query()
            ->with(['items'])
            ->where(function ($query) use ($now): void {
                $query->where(function ($draft) use ($now): void {
                    $draft->where('status', OrderStatus::PendingConfirmation)
                        ->whereNotNull('confirmation_deadline')
                        ->where('confirmation_deadline', '<=', $now);
                })->orWhere(function ($payment) use ($now): void {
                    $payment->where('status', OrderStatus::PendingPayment)
                        ->whereNotNull('payment_deadline')
                        ->where('payment_deadline', '<=', $now);
                });
            })
            ->get();

        if ($expiredOrders->isEmpty()) {
            $this->info('Tidak ada pesanan kedaluwarsa yang perlu dibatalkan.');

            return self::SUCCESS;
        }

        $cancelledCount = 0;
        $totalItemsRestored = 0;

        foreach ($expiredOrders as $order) {
            DB::transaction(function () use ($order, &$cancelledCount, &$totalItemsRestored): void {
                /** @var Order|null $lockedOrder */
                $lockedOrder = Order::query()->with('items')->lockForUpdate()->find($order->id);

                if (! $lockedOrder || ! in_array($lockedOrder->status, [
                    OrderStatus::PendingConfirmation,
                    OrderStatus::PendingPayment,
                ], true)) {
                    return;
                }

                $isDraft = $lockedOrder->status === OrderStatus::PendingConfirmation;
                $restoredStock = false;

                if (! $isDraft && $lockedOrder->stock_deducted) {
                    foreach ($lockedOrder->items as $item) {
                        $product = null;
                        if ($item->product_id !== null) {
                            $product = Product::query()->lockForUpdate()->find($item->product_id);
                        } elseif ($item->product_slug !== '') {
                            $product = Product::query()
                                ->whereRaw('LOWER(slug) = ?', [strtolower($item->product_slug)])
                                ->lockForUpdate()
                                ->first();
                        }

                        if ($product !== null) {
                            $product->increment('stock', $item->qty);
                            $product->update([
                                'sold' => max(0, $product->sold - $item->qty),
                            ]);
                            $totalItemsRestored += $item->qty;
                            $restoredStock = true;
                        }
                    }
                }

                if (! $isDraft && $lockedOrder->coupon_redeemed && $lockedOrder->coupon_code !== null) {
                    Coupon::query()
                        ->whereRaw('UPPER(code) = ?', [strtoupper($lockedOrder->coupon_code)])
                        ->lockForUpdate()
                        ->first()
                        ?->decrementUsage();
                }

                $lockedOrder->status = OrderStatus::Cancelled;
                $lockedOrder->stock_deducted = false;
                $lockedOrder->coupon_redeemed = false;
                $lockedOrder->save();

                $lockedOrder->timelines()->create([
                    'status' => OrderStatus::Cancelled->value,
                    'note' => $isDraft
                        ? 'Dibatalkan otomatis oleh sistem karena draft WhatsApp melewati batas konfirmasi.'
                        : 'Dibatalkan otomatis oleh sistem karena melewati batas waktu pembayaran.',
                    'created_at' => now(),
                ]);

                RealtimeEvent::publish('orders', [
                    'action' => 'status_updated',
                    'code' => $lockedOrder->code,
                    'status' => OrderStatus::Cancelled->value,
                ]);

                if ($restoredStock) {
                    RealtimeEvent::publish('products', [
                        'action' => 'stock_restored',
                        'code' => $lockedOrder->code,
                    ]);
                }

                $cancelledCount++;
            });
        }

        $this->info("Berhasil membatalkan {$cancelledCount} pesanan kedaluwarsa. Total {$totalItemsRestored} unit stok dikembalikan ke katalog.");

        return self::SUCCESS;
    }
}
