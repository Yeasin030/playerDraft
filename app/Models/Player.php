<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Player extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'name',
        'role',
        'batting_style',
        'bowling_style',
        'nationality',
        'jersey_number',
        'image_url',
        'matches_played',
        'runs',
        'batting_average',
        'strike_rate',
        'wickets',
        'economy_rate',
        'status',
        'current_bid',
        'current_highest_bidder_id',
        'sold_to_team_id',
        'sold_price',
        'stage_order',
    ];

    protected $casts = [
        'category_id' => 'integer',
        'jersey_number' => 'integer',
        'matches_played' => 'integer',
        'runs' => 'integer',
        'batting_average' => 'float',
        'strike_rate' => 'float',
        'wickets' => 'integer',
        'economy_rate' => 'float',
        'current_bid' => 'integer',
        'sold_price' => 'integer',
        'stage_order' => 'integer',
    ];

    protected $appends = [
        'next_bid_amount',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function soldToTeam(): BelongsTo
    {
        return $this->belongsTo(Team::class, 'sold_to_team_id');
    }

    public function currentHighestBidder(): BelongsTo
    {
        return $this->belongsTo(Team::class, 'current_highest_bidder_id');
    }

    public function bids(): HasMany
    {
        return $this->hasMany(Bid::class)->orderByDesc('id');
    }

    /**
     * Compute next required bid amount.
     * Rule: First bid opens at opening_bid (base_price + 50).
     * Subsequent bids increase by +50.
     */
    public function getNextBidAmountAttribute(): int
    {
        if ($this->current_bid && $this->current_bid > 0) {
            return $this->current_bid + 50;
        }

        if ($this->relationLoaded('category') && $this->category) {
            return $this->category->opening_bid;
        }

        return 550; // Fallback default
    }
}

