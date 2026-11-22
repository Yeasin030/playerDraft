<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TimerSync implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int $secondsRemaining,
        public bool $isRunning,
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
        return 'timer.sync';
    }
}

