<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->string('source', 24)->default('web')->after('status');
            $table->boolean('stock_deducted')->default(true)->after('source');
            $table->boolean('coupon_redeemed')->default(true)->after('stock_deducted');
            $table->date('delivery_date')->nullable()->after('shipping_address');
            $table->string('delivery_slot', 64)->nullable()->after('delivery_date');
            $table->timestamp('confirmation_deadline')->nullable()->after('payment_deadline');
            $table->timestamp('whatsapp_sent_at')->nullable()->after('confirmation_deadline');
        });

        // Data lama sudah memotong stok dan memakai kupon saat checkout.
        DB::table('orders')->update([
            'source' => 'web',
            'stock_deducted' => true,
            'coupon_redeemed' => DB::raw('CASE WHEN coupon_code IS NULL THEN 0 ELSE 1 END'),
        ]);
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table): void {
            $table->dropColumn([
                'source',
                'stock_deducted',
                'coupon_redeemed',
                'delivery_date',
                'delivery_slot',
                'confirmation_deadline',
                'whatsapp_sent_at',
            ]);
        });
    }
};
