<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuctionState extends Model
{
    use HasFactory;

    protected $fillable = [
        'status',
        'current_player_id',
        'current_category_id',
        'timer_seconds',
        'timer_ends_at',
        'is_timer_running',
    ];

    protected $casts = [
        'timer_seconds' => 'integer',
        'timer_ends_at' => 'datetime',
        'is_timer_running' => 'boolean',
    ];

    public function currentPlayer(): BelongsTo
    {
        return $this->belongsTo(Player::class, 'current_player_id');
    }

    public function currentCategory(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'current_category_id');
    }

    public static function current(): self
    {
        return self::firstOrCreate(
            ['id' => 1],
            [
                'status' => 'IDLE',
                'timer_seconds' => 20,
                'is_timer_running' => false,
            ]
        );
    }
}

