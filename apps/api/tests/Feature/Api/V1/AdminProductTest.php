<?php

use App\Enums\Role;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * Valid 1x1 transparent PNG bytes so tests pass image/mime validation without GD.
 */
function fakeValidProductPng(string $name = 'bouquet.png'): UploadedFile
{
    $pngBytes = base64_decode(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        true,
    );

    return UploadedFile::fake()->createWithContent($name, $pngBytes !== false ? $pngBytes : '');
}

function makeAdminUser(): User
{
    $admin = User::factory()->create();
    $admin->forceFill(['role' => Role::Admin])->save();

    return $admin;
}

test('admin can create a product with uploaded image and storefront returns that exact image URL', function () {
    Storage::fake('public');
    $admin = makeAdminUser();

    $response = $this->actingAs($admin)->post('/api/v1/admin/products', [
        'name' => 'Buket Mawar Upload Tes',
        'sku' => 'DF-IMG-001',
        'category' => 'Mawar',
        'price' => 175000,
        'stock' => 10,
        'stockUnit' => 'Buket',
        'minThreshold' => 3,
        'isPublished' => '1',
        'isCustomizable' => '1',
        'description' => 'Deskripsi buket mawar segar dengan foto asli.',
        'botanicalTags' => ['Red Rose', 'Baby Breath'],
        'image' => fakeValidProductPng('mawar-asli.png'),
    ], ['Accept' => 'application/json']);

    $response->assertCreated();
    $imageUrl = (string) $response->json('data.imageUrl');
    expect($imageUrl)->toContain('/storage/products/');

    $relativePath = substr($imageUrl, strpos($imageUrl, '/storage/') + strlen('/storage/'));
    Storage::disk('public')->assertExists($relativePath);

    $slug = (string) $response->json('data.slug');
    $detail = $this->getJson("/api/v1/products/{$slug}")
        ->assertOk()
        ->assertJsonPath('image', $imageUrl)
        ->assertJsonPath('imageUrl', $imageUrl)
        ->assertJsonPath('gallery.0', $imageUrl)
        ->assertJsonPath('botanicalTags', ['Red Rose', 'Baby Breath']);

    $botanicalSpec = collect($detail->json('specs'))->firstWhere('label', 'Komposisi Botani');
    expect($botanicalSpec)->toBe([
        'label' => 'Komposisi Botani',
        'value' => 'Red Rose, Baby Breath',
    ]);
});

test('admin can normalize and clear botanical tags even during multipart image update', function () {
    Storage::fake('public');
    $admin = makeAdminUser();

    $createRes = $this->actingAs($admin)->postJson('/api/v1/admin/products', [
        'name' => 'Buket Botani Tes',
        'sku' => 'DF-BOT-001',
        'category' => 'Mawar',
        'price' => 160000,
        'stock' => 5,
        'botanicalTags' => ['  Peony Pink  ', 'peony pink', 'Eucalyptus', '   '],
    ])->assertCreated();

    expect($createRes->json('data.botanicalTags'))->toBe(['Peony Pink', 'Eucalyptus']);

    $productId = (int) $createRes->json('data.id');
    $slug = (string) $createRes->json('data.slug');

    // Clear all tags alongside multipart image upload using clearBotanicalTags=1
    $this->actingAs($admin)->post("/api/v1/admin/products/{$productId}", [
        'clearBotanicalTags' => '1',
        'image' => fakeValidProductPng('updated.png'),
    ], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonPath('data.botanicalTags', []);

    $detail = $this->getJson("/api/v1/products/{$slug}")
        ->assertOk()
        ->assertJsonPath('botanicalTags', []);

    $botanicalSpec = collect($detail->json('specs'))->firstWhere('label', 'Komposisi Botani');
    expect($botanicalSpec)->toBeNull();
});

test('admin product endpoints validate image MIME type and http/https imageUrl', function () {
    Storage::fake('public');
    $admin = makeAdminUser();

    // Reject unsupported file format (GIF)
    $gifBytes = base64_decode('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', true);
    $gif = UploadedFile::fake()->createWithContent('anim.gif', $gifBytes !== false ? $gifBytes : '');

    $this->actingAs($admin)
        ->post('/api/v1/admin/products', [
            'name' => 'Buket GIF Invalid',
            'sku' => 'DF-GIF-001',
            'category' => 'Mawar',
            'price' => 100000,
            'stock' => 5,
            'image' => $gif,
        ], ['Accept' => 'application/json'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['image']);

    // Reject unsafe/malformed imageUrl
    $this->actingAs($admin)
        ->postJson('/api/v1/admin/products', [
            'name' => 'Buket URL Invalid',
            'sku' => 'DF-URL-001',
            'category' => 'Mawar',
            'price' => 100000,
            'stock' => 5,
            'imageUrl' => 'javascript:alert(1)',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['imageUrl']);

    // Accept valid localhost and https image URLs
    $this->actingAs($admin)
        ->postJson('/api/v1/admin/products', [
            'name' => 'Buket URL Valid',
            'sku' => 'DF-URL-002',
            'category' => 'Mawar',
            'price' => 120000,
            'stock' => 5,
            'imageUrl' => 'http://localhost:8000/storage/products/sample.png',
        ])
        ->assertCreated()
        ->assertJsonPath('data.imageUrl', 'http://localhost:8000/storage/products/sample.png');
});

test('updating or clearing product image cleans up old stored file on disk', function () {
    Storage::fake('public');
    $admin = makeAdminUser();

    // 1. Create with uploaded image
    $createRes = $this->actingAs($admin)->post('/api/v1/admin/products', [
        'name' => 'Buket Ganti Gambar',
        'sku' => 'DF-IMG-UPD',
        'category' => 'Wisuda',
        'price' => 150000,
        'stock' => 6,
        'image' => fakeValidProductPng('first.png'),
    ], ['Accept' => 'application/json'])->assertCreated();

    $productId = (int) $createRes->json('data.id');
    $firstUrl = (string) $createRes->json('data.imageUrl');
    $firstPath = substr($firstUrl, strpos($firstUrl, '/storage/') + strlen('/storage/'));
    Storage::disk('public')->assertExists($firstPath);

    // 2. Replace with new uploaded image -> first file deleted
    $replaceRes = $this->actingAs($admin)->post("/api/v1/admin/products/{$productId}", [
        'image' => fakeValidProductPng('second.png'),
    ], ['Accept' => 'application/json'])->assertOk();

    $secondUrl = (string) $replaceRes->json('data.imageUrl');
    $secondPath = substr($secondUrl, strpos($secondUrl, '/storage/') + strlen('/storage/'));
    Storage::disk('public')->assertMissing($firstPath);
    Storage::disk('public')->assertExists($secondPath);

    // 3. Replace with external URL -> second file deleted
    $this->actingAs($admin)->patchJson("/api/v1/admin/products/{$productId}", [
        'imageUrl' => 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7',
    ])->assertOk()
        ->assertJsonPath('data.imageUrl', 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7');
    Storage::disk('public')->assertMissing($secondPath);

    // 4. Upload third file then clear imageUrl to null -> DB cleared & file deleted
    $thirdRes = $this->actingAs($admin)->post("/api/v1/admin/products/{$productId}", [
        'image' => fakeValidProductPng('third.png'),
    ], ['Accept' => 'application/json'])->assertOk();
    $thirdUrl = (string) $thirdRes->json('data.imageUrl');
    $thirdPath = substr($thirdUrl, strpos($thirdUrl, '/storage/') + strlen('/storage/'));
    Storage::disk('public')->assertExists($thirdPath);

    $this->actingAs($admin)->patchJson("/api/v1/admin/products/{$productId}", [
        'imageUrl' => null,
    ])->assertOk()
        ->assertJsonPath('data.imageUrl', null);

    expect(Product::query()->findOrFail($productId)->image_url)->toBeNull();
    Storage::disk('public')->assertMissing($thirdPath);
});

test('deleting a product removes its stored image from disk', function () {
    Storage::fake('public');
    $admin = makeAdminUser();

    $createRes = $this->actingAs($admin)->post('/api/v1/admin/products', [
        'name' => 'Buket Akan Dihapus',
        'sku' => 'DF-IMG-DEL',
        'category' => 'Kado',
        'price' => 90000,
        'stock' => 2,
        'image' => fakeValidProductPng('delete-me.png'),
    ], ['Accept' => 'application/json'])->assertCreated();

    $productId = (int) $createRes->json('data.id');
    $imageUrl = (string) $createRes->json('data.imageUrl');
    $relativePath = substr($imageUrl, strpos($imageUrl, '/storage/') + strlen('/storage/'));
    Storage::disk('public')->assertExists($relativePath);

    $this->actingAs($admin)->deleteJson("/api/v1/admin/products/{$productId}")
        ->assertNoContent();

    Storage::disk('public')->assertMissing($relativePath);
});

test('isCustomizable toggle is persisted and reflected in storefront product detail', function () {
    $admin = makeAdminUser();

    $createRes = $this->actingAs($admin)->postJson('/api/v1/admin/products', [
        'name' => 'Buket Desain Standar',
        'sku' => 'DF-NCST-001',
        'category' => 'Mawar',
        'price' => 110000,
        'stock' => 6,
        'isCustomizable' => false,
    ])->assertCreated();

    $slug = (string) $createRes->json('data.slug');
    $productId = (int) $createRes->json('data.id');

    $detail = $this->getJson("/api/v1/products/{$slug}")
        ->assertOk()
        ->assertJsonPath('isCustomizable', false)
        ->assertJsonCount(1, 'wraps')
        ->assertJsonPath('wraps.0.id', 'standard');

    $customSpec = collect($detail->json('specs'))->firstWhere('label', 'Kustomisasi');
    expect($customSpec['value'] ?? null)->toContain('non-kustom');

    // Toggle back to customizable = true
    $this->actingAs($admin)->patchJson("/api/v1/admin/products/{$productId}", [
        'isCustomizable' => true,
    ])->assertOk()->assertJsonPath('data.isCustomizable', true);

    $this->getJson("/api/v1/products/{$slug}")
        ->assertOk()
        ->assertJsonPath('isCustomizable', true)
        ->assertJsonCount(4, 'wraps');
});

test('newly added admin product category appears in catalog counts and is filterable', function () {
    $admin = makeAdminUser();

    $this->actingAs($admin)->postJson('/api/v1/admin/products', [
        'name' => 'Luxury Bloom Box Ivory',
        'sku' => 'DF-BOX-901',
        'category' => 'Bloom Box',
        'price' => 450000,
        'stock' => 7,
        'isPublished' => true,
    ])->assertCreated();

    $this->getJson('/api/v1/products')
        ->assertOk()
        ->assertJsonPath('counts.Bloom Box', 1);

    $this->getJson('/api/v1/products?category=Bloom%20Box')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('items.0.name', 'Luxury Bloom Box Ivory');
});

test('stockUnit and minThreshold are exposed on storefront list and product detail', function () {
    $admin = makeAdminUser();

    $createRes = $this->actingAs($admin)->postJson('/api/v1/admin/products', [
        'name' => 'Anggrek Bulan Pot Keramik',
        'sku' => 'DF-ANG-707',
        'category' => 'Anggrek',
        'price' => 320000,
        'stock' => 8,
        'stockUnit' => 'Pot',
        'minThreshold' => 10,
        'isPublished' => true,
    ])->assertCreated();

    $slug = (string) $createRes->json('data.slug');

    $this->getJson('/api/v1/products?search=DF-ANG-707')
        ->assertOk()
        ->assertJsonPath('items.0.stockUnit', 'Pot')
        ->assertJsonPath('items.0.minThreshold', 10);

    $this->getJson("/api/v1/products/{$slug}")
        ->assertOk()
        ->assertJsonPath('stockUnit', 'Pot')
        ->assertJsonPath('minThreshold', 10);
});

test('normalizes custom slug before validation to return 422 on collision and prevent empty slugs', function () {
    $admin = makeAdminUser();

    $first = $this->actingAs($admin)->postJson('/api/v1/admin/products', [
        'name' => 'Buket Mawar Senja',
        'sku' => 'DF-SLG-001',
        'slug' => 'buket-mawar-senja',
        'category' => 'Mawar',
        'price' => 150000,
        'stock' => 5,
    ])->assertCreated();

    // Un-slugified input that normalizes to the same slug returns 422 instead of 500 DB error
    $this->actingAs($admin)->postJson('/api/v1/admin/products', [
        'name' => 'Buket Mawar Senja 2',
        'sku' => 'DF-SLG-002',
        'slug' => 'Buket Mawar Senja---',
        'category' => 'Mawar',
        'price' => 150000,
        'stock' => 5,
    ])->assertUnprocessable()
        ->assertJsonValidationErrors(['slug']);

    // Hyphen-only slug falls back cleanly to a non-empty auto-generated slug
    $fallback = $this->actingAs($admin)->postJson('/api/v1/admin/products', [
        'name' => 'Buket Anggrek Malam',
        'sku' => 'DF-SLG-003',
        'slug' => '---',
        'category' => 'Anggrek',
        'price' => 250000,
        'stock' => 3,
    ])->assertCreated();

    expect($fallback->json('data.slug'))->toBe('buket-anggrek-malam');

    // Clearing slug during update never saves an empty string
    $firstId = (int) $first->json('data.id');
    $this->actingAs($admin)->patchJson("/api/v1/admin/products/{$firstId}", [
        'slug' => '---',
    ])->assertOk()
        ->assertJsonPath('data.slug', 'buket-mawar-senja');
});
