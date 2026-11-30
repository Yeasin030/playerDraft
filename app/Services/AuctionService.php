<?php

namespace App\Services;

use App\Events\AuctionReset;
use App\Events\BidPlaced;
use App\Events\PlayerSold;
use App\Events\PlayerStageChanged;
use App\Events\PlayerUnsold;
use App\Events\TimerSync;
use App\Models\AuctionState;
use App\Models\Bid;
use App\Models\Category;
use App\Models\Player;
use App\Models\Team;
use App\Models\User;
use DomainException;
use Illuminate\Support\Facades\DB;

class AuctionService
{
    /**
     * Place a real-time bid with strict row-level locking & ACID transaction.
     */
    public function placeBid(User $user, int $playerId, ?int $teamId = null): array
    {
        // 1. Resolve bidding team securely
        if ($user->isManager()) {
            $team = $user->team;
            if (!$team) {
                throw new DomainException('No team is linked to your manager account.');
            }
            $targetTeamId = $team->id;
        } elseif ($user->isAdmin()) {
            if (!$teamId) {
                throw new DomainException('Admin must select a team to place a bid on their behalf.');
            }
            $targetTeamId = $teamId;
        } else {
            throw new DomainException('Unauthorized role for bidding.');
        }

        // 2. Strict ACID Transaction with SELECT ... FOR UPDATE
        return DB::transaction(function () use ($playerId, $targetTeamId) {
            // Lock player row
            /** @var Player $player */
            $player = Player::with(['category', 'currentHighestBidder'])
                ->where('id', $playerId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($player->status !== 'ON_STAGE') {
                throw new DomainException("Player {$player->name} is not currently on the auction block.");
            }

            // Lock team row
            /** @var Team $team */
            $team = Team::with('players')
                ->where('id', $targetTeamId)
                ->lockForUpdate()
                ->firstOrFail();

            $category = $player->category;
            $allCategories = Category::orderBy('sort_order')->get();

            // Self-Bid Prevention
            if ($player->current_highest_bidder_id === $team->id) {
                throw new DomainException("Team '{$team->name}' is already the highest bidder. Self-bidding is not allowed.");
            }

            // Squad Capacity Check
            $draftedCategoryIds = $team->players()->pluck('category_id')->toArray();
            if (count($draftedCategoryIds) >= 9) {
                throw new DomainException("Team '{$team->name}' already drafted maximum 9 players.");
            }

            // One Player Per Category Rule
            if (in_array($category->id, $draftedCategoryIds)) {
                throw new DomainException("Team '{$team->name}' already won a player in Category {$category->code}.");
            }

            // Dynamic Max-Bid Calculation
            $guard = $team->calculateDynamicMaxBid($category, $allCategories);
            $maxBidAllowed = $guard['max_bid'];

            // Calculate next bid amount
            $nextBid = ($player->current_bid && $player->current_bid > 0)
                ? ($player->current_bid + 50)
                : $category->opening_bid;

            if ($nextBid > $maxBidAllowed) {
                throw new DomainException(
                    "Bid of {$nextBid} TK exceeds dynamic max bid limit ({$maxBidAllowed} TK). " .
                    "A mandatory reserve of {$guard['required_reserve']} TK must be retained for remaining categories."
                );
            }

            // Insert bid record
            $bidCount = Bid::where('player_id', $player->id)->count() + 1;
            $bid = Bid::create([
                'player_id' => $player->id,
                'team_id' => $team->id,
                'amount' => $nextBid,
                'bid_count' => $bidCount,
            ]);

            // Update player's active stage bid
            $player->current_bid = $nextBid;
            $player->current_highest_bidder_id = $team->id;
            $player->save();

            // Reset auction countdown timer on active bid
            $state = AuctionState::current();
            $state->timer_seconds = 20;
            $state->timer_ends_at = now()->addSeconds(20);
            $state->is_timer_running = true;
            $state->save();

            $teamsSummary = $this->getTeamsSummary($category);
            $timestamp = now()->toISOString();

            // Broadcast real-time event safely
            $this->safeBroadcast(new BidPlaced(
                playerId: $player->id,
                teamId: $team->id,
                teamName: $team->name,
                teamShortCode: $team->short_code,
                teamColor: $team->color,
                amount: $nextBid,
                bidCount: $bidCount,
                nextBidAmount: $nextBid + 50,
                teamsSummary: $teamsSummary,
                timestamp: $timestamp,
                teamLogo: $team->logo
            ));

            return [
                'success' => true,
                'bid' => $bid,
                'player' => $player->fresh(['category', 'currentHighestBidder']),
                'teamsSummary' => $teamsSummary,
            ];
        });
    }

    /**
     * Bring player to auction stage.
     */
    public function bringPlayerToStage(int $playerId): Player
    {
        return DB::transaction(function () use ($playerId) {
            $player = Player::with('category')->where('id', $playerId)->lockForUpdate()->firstOrFail();

            if (in_array($player->status, ['SOLD'])) {
                throw new DomainException("Player {$player->name} has already been sold.");
            }

            // Reset stage on any previous on-stage player
            Player::where('status', 'ON_STAGE')
                ->where('id', '!=', $playerId)
                ->update([
                    'status' => 'UNSOLD',
                    'current_bid' => null,
                    'current_highest_bidder_id' => null,
                ]);

            $player->status = 'ON_STAGE';
            $player->current_bid = null;
            $player->current_highest_bidder_id = null;
            $player->save();

            $state = AuctionState::current();
            $state->status = 'IN_PROGRESS';
            $state->current_player_id = $player->id;
            $state->current_category_id = $player->category_id;
            $state->timer_seconds = 20;
            $state->timer_ends_at = now()->addSeconds(20);
            $state->is_timer_running = true;
            $state->save();

            $teamsSummary = $this->getTeamsSummary($player->category);
            $timestamp = now()->toISOString();

            $playerData = $this->formatPlayerForBroadcast($player);
            $categoryData = $player->category->toArray();

            $this->safeBroadcast(new PlayerStageChanged(
                player: $playerData,
                category: $categoryData,
                auctionState: $state->toArray(),
                teamsSummary: $teamsSummary,
                timestamp: $timestamp
            ));

            return $player;
        });
    }

    /**
     * Hammer Down: Sell player to current highest bidder.
     */
    public function sellPlayer(int $playerId): array
    {
        return DB::transaction(function () use ($playerId) {
            /** @var Player $player */
            $player = Player::with(['category', 'currentHighestBidder'])
                ->where('id', $playerId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($player->status !== 'ON_STAGE') {
                throw new DomainException("Player {$player->name} is not on stage.");
            }

            if (!$player->current_highest_bidder_id || !$player->current_bid) {
                throw new DomainException("Cannot sell player {$player->name} without any active bids. Use 'Mark Unsold' instead.");
            }

            /** @var Team $team */
            $team = Team::where('id', $player->current_highest_bidder_id)->lockForUpdate()->firstOrFail();

            // Deduct spent budget
            $team->spent_budget += $player->current_bid;
            $team->save();

            // Update player status
            $player->status = 'SOLD';
            $player->sold_to_team_id = $team->id;
            $player->sold_price = $player->current_bid;
            $player->save();

            // Clear auction stage
            $state = AuctionState::current();
            $state->current_player_id = null;
            $state->is_timer_running = false;
            $state->save();

            $teamsSummary = $this->getTeamsSummary();
            $timestamp = now()->toISOString();

            $this->safeBroadcast(new PlayerSold(
                playerId: $player->id,
                playerName: $player->name,
                teamId: $team->id,
                teamName: $team->name,
                teamShortCode: $team->short_code,
                teamColor: $team->color,
                soldPrice: $player->sold_price,
                categoryCode: $player->category->code,
                teamsSummary: $teamsSummary,
                timestamp: $timestamp
            ));

            return [
                'success' => true,
                'player' => $player->fresh(['category', 'soldToTeam']),
                'teamsSummary' => $teamsSummary,
            ];
        });
    }

    /**
     * Pass player as UNSOLD.
     */
    public function markUnsold(int $playerId): Player
    {
        return DB::transaction(function () use ($playerId) {
            /** @var Player $player */
            $player = Player::with('category')->where('id', $playerId)->lockForUpdate()->firstOrFail();

            $player->status = 'UNSOLD';
            $player->current_bid = null;
            $player->current_highest_bidder_id = null;
            $player->save();

            $state = AuctionState::current();
            $state->current_player_id = null;
            $state->is_timer_running = false;
            $state->save();

            $teamsSummary = $this->getTeamsSummary();
            $timestamp = now()->toISOString();

            $this->safeBroadcast(new PlayerUnsold(
                playerId: $player->id,
                playerName: $player->name,
                categoryCode: $player->category->code,
                teamsSummary: $teamsSummary,
                timestamp: $timestamp
            ));

            return $player;
        });
    }

    /**
     * Sync Timer broadcast.
     */
    public function syncTimer(int $seconds, bool $isRunning): void
    {
        $state = AuctionState::current();
        $state->timer_seconds = $seconds;
        $state->is_timer_running = $isRunning;
        $state->timer_ends_at = $isRunning ? now()->addSeconds($seconds) : null;
        $state->save();

        $this->safeBroadcast(new TimerSync(
            secondsRemaining: $seconds,
            isRunning: $isRunning,
            timestamp: now()->toISOString()
        ));
    }

    /**
     * Reset auction state to fresh beginning.
     */
    public function resetAuction(): void
    {
        DB::transaction(function () {
            Bid::query()->delete();

            Player::query()->update([
                'status' => 'UPCOMING',
                'current_bid' => null,
                'current_highest_bidder_id' => null,
                'sold_to_team_id' => null,
                'sold_price' => null,
            ]);

            Team::query()->update([
                'spent_budget' => 0,
            ]);

            $firstCategory = Category::orderBy('sort_order')->first();
            $state = AuctionState::current();
            $state->update([
                'status' => 'IDLE',
                'current_player_id' => null,
                'current_category_id' => $firstCategory?->id,
                'timer_seconds' => 20,
                'timer_ends_at' => null,
                'is_timer_running' => false,
            ]);
        });

        $teamsSummary = $this->getTeamsSummary();
        $timestamp = now()->toISOString();

        $this->safeBroadcast(new AuctionReset(
            teamsSummary: $teamsSummary,
            timestamp: $timestamp
        ));
    }

    /**
     * Safely dispatch broadcast event without rolling back database transaction if Reverb daemon is offline.
     */
    protected function safeBroadcast(object $event): void
    {
        try {
            event($event);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('WebSocket Broadcast Warning: ' . $e->getMessage());
        }
    }

    /**
     * Summary of all teams with dynamic max-bid calculations for current category.
     */
    public function getTeamsSummary(?Category $currentCategory = null): array
    {
        $allCategories = Category::orderBy('sort_order')->get();
        $teams = Team::with(['players.category', 'manager'])->get();

        return $teams->map(function (Team $team) use ($currentCategory, $allCategories) {
            $guard = $currentCategory ? $team->calculateDynamicMaxBid($currentCategory, $allCategories) : null;

            return [
                'id' => $team->id,
                'name' => $team->name,
                'short_code' => $team->short_code,
                'color' => $team->color,
                'logo' => $team->logo,
                'total_budget' => $team->total_budget,
                'spent_budget' => $team->spent_budget,
                'remaining_budget' => $team->remaining_budget,
                'squad_count' => $team->players->count(),
                'manager_name' => $team->manager?->name,
                'drafted_category_codes' => $team->players->pluck('category.code')->filter()->values()->toArray(),
                'players' => $team->players->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'role' => $p->role,
                    'category_code' => $p->category?->code,
                    'sold_price' => $p->sold_price,
                ])->values()->toArray(),
                'guard' => $guard,
            ];
        })->toArray();
    }

    /**
     * Full aggregated payload for initial view load.
     */
    public function getAuctionPayload(?User $user = null): array
    {
        $state = AuctionState::with(['currentPlayer.category', 'currentPlayer.currentHighestBidder', 'currentCategory'])->first()
            ?? AuctionState::current();

        $currentPlayer = $state->currentPlayer;
        $currentCategory = $currentPlayer?->category ?? $state->currentCategory ?? Category::orderBy('sort_order')->first();

        $allCategories = Category::withCount(['players as total_count', 'players as sold_count' => function ($query) {
            $query->where('status', 'SOLD');
        }])->orderBy('sort_order')->get();

        $teamsSummary = $this->getTeamsSummary($currentCategory);

        $recentBids = [];
        if ($currentPlayer) {
            $recentBids = Bid::with('team')
                ->where('player_id', $currentPlayer->id)
                ->orderByDesc('id')
                ->take(10)
                ->get()
                ->map(fn ($b) => [
                    'id' => $b->id,
                    'amount' => $b->amount,
                    'bid_count' => $b->bid_count,
                    'team_id' => $b->team_id,
                    'team_name' => $b->team->name,
                    'team_short_code' => $b->team->short_code,
                    'team_color' => $b->team->color,
                    'team_logo' => $b->team->logo,
                    'created_at' => $b->created_at->toISOString(),
                ])->toArray();
        }

        $upcomingPlayers = Player::with('category')
            ->where('status', 'UPCOMING')
            ->orderBy('stage_order')
            ->take(12)
            ->get();

        $allPlayersCount = Player::count();
        $soldPlayersCount = Player::where('status', 'SOLD')->count();
        $unsoldPlayersCount = Player::where('status', 'UNSOLD')->count();

        // If user is manager, compute their team info
        $myTeam = null;
        if ($user && $user->isManager()) {
            $userTeam = $user->team;
            if ($userTeam) {
                $myTeam = collect($teamsSummary)->firstWhere('id', $userTeam->id);
            }
        }

        $lastSoldPlayerModel = Player::with(['category', 'soldToTeam'])
            ->where('status', 'SOLD')
            ->orderByDesc('updated_at')
            ->first();

        $lastSoldPlayer = $lastSoldPlayerModel ? [
            'id' => $lastSoldPlayerModel->id,
            'name' => $lastSoldPlayerModel->name,
            'sold_price' => $lastSoldPlayerModel->sold_price,
            'category_code' => $lastSoldPlayerModel->category?->code,
            'team_name' => $lastSoldPlayerModel->soldToTeam?->name,
            'team_short_code' => $lastSoldPlayerModel->soldToTeam?->short_code,
            'team_color' => $lastSoldPlayerModel->soldToTeam?->color,
            'team_logo' => $lastSoldPlayerModel->soldToTeam?->logo,
        ] : null;

        $lastUnsoldPlayerModel = Player::with('category')
            ->where('status', 'UNSOLD')
            ->orderByDesc('updated_at')
            ->first();

        $lastUnsoldPlayer = $lastUnsoldPlayerModel ? [
            'id' => $lastUnsoldPlayerModel->id,
            'name' => $lastUnsoldPlayerModel->name,
            'category_code' => $lastUnsoldPlayerModel->category?->code,
        ] : null;

        $timerRemaining = $state->timer_seconds;
        if ($state->is_timer_running && $state->timer_ends_at) {
            $timerRemaining = max(0, (int) now()->diffInSeconds($state->timer_ends_at, false));
        }

        return [
            'state' => [
                'status' => $state->status,
                'timer_seconds' => $timerRemaining,
                'is_timer_running' => $state->is_timer_running,
                'current_player_id' => $state->current_player_id,
                'current_category_id' => $currentCategory?->id,
            ],
            'current_player' => $currentPlayer ? $this->formatPlayerForBroadcast($currentPlayer) : null,
            'current_category' => $currentCategory,
            'categories' => $allCategories,
            'teams' => $teamsSummary,
            'recent_bids' => $recentBids,
            'upcoming_players' => $upcomingPlayers,
            'my_team' => $myTeam,
            'last_sold_player' => $lastSoldPlayer,
            'last_unsold_player' => $lastUnsoldPlayer,
            'server_time' => now()->timestamp,
            'stats' => [
                'total_players' => $allPlayersCount,
                'sold_players' => $soldPlayersCount,
                'unsold_players' => $unsoldPlayersCount,
                'remaining_players' => $allPlayersCount - $soldPlayersCount,
            ],
            'auth_user' => $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_admin' => $user->isAdmin(),
                'is_manager' => $user->isManager(),
                'team_id' => $user->team?->id,
            ] : null,
        ];
    }

    private function formatPlayerForBroadcast(Player $player): array
    {
        return [
            'id' => $player->id,
            'name' => $player->name,
            'role' => $player->role,
            'category_id' => $player->category_id,
            'category_code' => $player->category?->code,
            'category_name' => $player->category?->name,
            'base_price' => $player->category?->base_price,
            'opening_bid' => $player->category?->opening_bid,
            'current_bid' => $player->current_bid,
            'next_bid_amount' => $player->next_bid_amount,
            'current_highest_bidder' => $player->currentHighestBidder ? [
                'id' => $player->currentHighestBidder->id,
                'name' => $player->currentHighestBidder->name,
                'short_code' => $player->currentHighestBidder->short_code,
                'color' => $player->currentHighestBidder->color,
                'logo' => $player->currentHighestBidder->logo,
            ] : null,
            'batting_style' => $player->batting_style,
            'bowling_style' => $player->bowling_style,
            'nationality' => $player->nationality,
            'jersey_number' => $player->jersey_number,
            'image_url' => $player->image_url,
            'matches_played' => $player->matches_played,
            'runs' => $player->runs,
            'batting_average' => $player->batting_average,
            'strike_rate' => $player->strike_rate,
            'wickets' => $player->wickets,
            'economy_rate' => $player->economy_rate,
            'status' => $player->status,
        ];
    }
}

