<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class BidPlaced implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int $playerId,
        public int $teamId,
        public string $teamName,
        public string $teamShortCode,
        public string $teamColor,
        public int $amount,
        public int $bidCount,
        public int $nextBidAmount,
        public array $teamsSummary,
        public string $timestamp,
        public ?string $teamLogo = null
    ) {}

    public function broadcastOn(): array
    {
        return [
            new Channel('auction'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'bid.placed';
    }
}

