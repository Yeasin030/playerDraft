<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'sort_order',
        'base_price',
        'opening_bid',
        'description',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'base_price' => 'integer',
        'opening_bid' => 'integer',
    ];

    public function players(): HasMany
    {
        return $this->hasMany(Player::class);
    }
}

