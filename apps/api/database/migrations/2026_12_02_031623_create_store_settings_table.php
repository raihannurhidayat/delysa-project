<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_settings', function (Blueprint $table): void {
            $table->id();
            $table->string('whatsapp_number', 32)->default('6287836681213');
            $table->string('whatsapp_display', 32)->default('0878-3668-1213');
            $table->timestamps();
        });

        DB::table('store_settings')->insert([
            'id' => 1,
            'whatsapp_number' => '6287836681213',
            'whatsapp_display' => '0878-3668-1213',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('store_settings');
    }
};
