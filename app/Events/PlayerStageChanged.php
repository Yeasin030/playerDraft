<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PlayerStageChanged implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public ?array $player,
        public ?array $category,
        public array $auctionState,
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
        return 'player.stage_changed';
    }
}

