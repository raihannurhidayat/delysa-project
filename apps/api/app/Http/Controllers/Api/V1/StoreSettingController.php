<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StoreSettingController extends Controller
{
    public function show(): JsonResponse
    {
        $setting = StoreSetting::singleton();

        return response()->json([
            'data' => $this->present($setting),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $rawNumber = $request->input('whatsapp_number', $request->input('whatsappNumber'));
        $rawDisplay = $request->input('whatsapp_display', $request->input('whatsappDisplay'));

        $request->merge([
            'whatsapp_number' => is_string($rawNumber) ? $rawNumber : '',
            'whatsapp_display' => is_string($rawDisplay) ? $rawDisplay : null,
        ]);

        /** @var array{whatsapp_number:string,whatsapp_display?:string|null} $validated */
        $validated = $request->validate([
            'whatsapp_number' => ['required', 'string', 'min:10', 'max:20', 'regex:/^[0-9]+$/'],
            'whatsapp_display' => ['nullable', 'string', 'max:32'],
        ]);

        $number = preg_replace('/\D+/', '', $validated['whatsapp_number']) ?? $validated['whatsapp_number'];
        if (str_starts_with($number, '0')) {
            $number = '62'.substr($number, 1);
        }
        $display = is_string($validated['whatsapp_display'] ?? null) && trim((string) $validated['whatsapp_display']) !== ''
            ? trim((string) $validated['whatsapp_display'])
            : $this->formatDisplay($number);

        $setting = StoreSetting::singleton();
        $setting->fill([
            'whatsapp_number' => $number,
            'whatsapp_display' => $display,
        ])->save();

        return response()->json([
            'data' => $this->present($setting),
        ]);
    }

    /**
     * @return array{whatsappNumber:string,whatsappDisplay:string}
     */
    private function present(StoreSetting $setting): array
    {
        return [
            'whatsappNumber' => (string) $setting->whatsapp_number,
            'whatsappDisplay' => (string) $setting->whatsapp_display,
        ];
    }

    private function formatDisplay(string $number): string
    {
        $local = preg_replace('/^62/', '0', $number) ?? $number;
        $digits = preg_replace('/\D+/', '', $local) ?? $local;
        if (strlen($digits) <= 4) {
            return $digits;
        }

        $head = substr($digits, 0, 4);
        $tail = substr($digits, 4);
        $groups = str_split($tail, 4);

        return trim($head.'-'.implode('-', $groups), '-');
    }
}
