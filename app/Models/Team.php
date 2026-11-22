<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Team extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'short_code',
        'color',
        'logo',
        'total_budget',
        'spent_budget',
        'manager_id',
    ];

    protected $casts = [
        'total_budget' => 'integer',
        'spent_budget' => 'integer',
    ];

    protected $appends = [
        'remaining_budget',
        'squad_count',
    ];

    public function manager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_id');
    }

    public function players(): HasMany
    {
        return $this->hasMany(Player::class, 'sold_to_team_id');
    }

    public function bids(): HasMany
    {
        return $this->hasMany(Bid::class);
    }

    public function getRemainingBudgetAttribute(): int
    {
        return max(0, $this->total_budget - $this->spent_budget);
    }

    public function getSquadCountAttribute(): int
    {
        return $this->players()->count();
    }

    /**
     * Check if team has already acquired a player in the given category.
     */
    public function hasPlayerFromCategory(int $categoryId): bool
    {
        return $this->players()->where('category_id', $categoryId)->exists();
    }

    /**
     * Calculate dynamic maximum allowed bid on a player from a given category,
     * ensuring sufficient reserve for remaining future unfilled categories.
     *
     * Dynamic Max-Bid Formula:
     * Reserve = Sum of base_price for all unfilled categories EXCLUDING the current category.
     * MaxBid = Remaining Budget - Reserve.
     */
    public function calculateDynamicMaxBid(Category $category, ?Collection $allCategories = null): array
    {
        $allCategories = $allCategories ?? Category::orderBy('sort_order')->get();
        $draftedCategoryIds = $this->players()->pluck('category_id')->toArray();

        $alreadyHasCategory = in_array($category->id, $draftedCategoryIds);
        $squadCount = count($draftedCategoryIds);

        // Required reserve is sum of base_price of all other unfilled categories
        $excludedCategoryIds = array_unique(array_merge($draftedCategoryIds, [$category->id]));
        $unfilledOtherCategories = $allCategories->whereNotIn('id', $excludedCategoryIds);
        $requiredReserve = (int) $unfilledOtherCategories->sum('base_price');

        $remainingBudget = $this->remaining_budget;
        $rawMaxBid = $remainingBudget - $requiredReserve;
        $maxBid = max(0, $rawMaxBid);

        $eligible = true;
        $reason = null;

        if ($squadCount >= 9) {
            $eligible = false;
            $reason = 'Squad is full (9/9 players acquired)';
        } elseif ($alreadyHasCategory) {
            $eligible = false;
            $reason = "Already drafted a player in Category {$category->code}";
        } elseif ($maxBid < $category->opening_bid) {
            $eligible = false;
            $reason = "Budget limit (Max bid: {$maxBid} TK < Opening bid: {$category->opening_bid} TK)";
        }

        return [
            'team_id' => $this->id,
            'remaining_budget' => $remainingBudget,
            'required_reserve' => $requiredReserve,
            'max_bid' => $maxBid,
            'already_has_category' => $alreadyHasCategory,
            'squad_count' => $squadCount,
            'eligible' => $eligible,
            'reason' => $reason,
            'unfilled_category_count' => $unfilledOtherCategories->count(),
        ];
    }
}

