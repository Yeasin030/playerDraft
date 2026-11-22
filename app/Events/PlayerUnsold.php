<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PlayerUnsold implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int $playerId,
        public string $playerName,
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
        return 'player.unsold';
    }
}

