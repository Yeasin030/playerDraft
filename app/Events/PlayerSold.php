<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PlayerSold implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int $playerId,
        public string $playerName,
        public int $teamId,
        public string $teamName,
        public string $teamShortCode,
        public string $teamColor,
        public int $soldPrice,
        public string $categoryCode,
        public array $teamsSummary,
        public string $timestamp
    ) {}

    public function broadcastOn(): array
    {
        return [
            new Channel('auction'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'player.sold';
    }
}

