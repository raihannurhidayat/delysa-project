<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    protected $fillable = [
        'whatsapp_number',
        'whatsapp_display',
    ];

    public static function singleton(): self
    {
        return self::query()->firstOrCreate(
            ['id' => 1],
            [
                'whatsapp_number' => '6287836681213',
                'whatsapp_display' => '0878-3668-1213',
            ],
        );
    }
}
