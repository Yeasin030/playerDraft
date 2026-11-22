<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('MANAGER')->after('email');
        });

        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code', 10)->unique();
            $table->unsignedInteger('sort_order')->unique();
            $table->unsignedInteger('base_price');
            $table->unsignedInteger('opening_bid');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('teams', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('short_code', 10)->unique();
            $table->string('color', 20)->default('#ffffff');
            $table->string('logo')->nullable();
            $table->unsignedInteger('total_budget')->default(5000);
            $table->unsignedInteger('spent_budget')->default(0);
            $table->foreignId('manager_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('players', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained('categories')->cascadeOnDelete();
            $table->string('name');
            $table->string('role'); // Batsman, Bowler, All-Rounder, Wicket-Keeper
            $table->string('batting_style')->nullable();
            $table->string('bowling_style')->nullable();
            $table->string('nationality')->default('Bangladesh');
            $table->unsignedInteger('jersey_number')->nullable();
            $table->string('image_url')->nullable();
            $table->unsignedInteger('matches_played')->default(0);
            $table->unsignedInteger('runs')->default(0);
            $table->decimal('batting_average', 6, 2)->default(0);
            $table->decimal('strike_rate', 6, 2)->default(0);
            $table->unsignedInteger('wickets')->default(0);
            $table->decimal('economy_rate', 5, 2)->default(0);
            $table->string('status', 20)->default('UPCOMING'); // UPCOMING, ON_STAGE, SOLD, UNSOLD
            $table->unsignedInteger('current_bid')->nullable();
            $table->foreignId('current_highest_bidder_id')->nullable()->constrained('teams')->nullOnDelete();
            $table->foreignId('sold_to_team_id')->nullable()->constrained('teams')->nullOnDelete();
            $table->unsignedInteger('sold_price')->nullable();
            $table->unsignedInteger('stage_order')->nullable();
            $table->timestamps();
        });

        Schema::create('bids', function (Blueprint $table) {
            $table->id();
            $table->foreignId('player_id')->constrained('players')->cascadeOnDelete();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->unsignedInteger('amount');
            $table->unsignedInteger('bid_count')->default(1);
            $table->timestamps();

            $table->index(['player_id', 'created_at']);
        });

        Schema::create('auction_states', function (Blueprint $table) {
            $table->id();
            $table->string('status', 30)->default('IDLE'); // IDLE, IN_PROGRESS, PAUSED, COMPLETED
            $table->foreignId('current_player_id')->nullable()->constrained('players')->nullOnDelete();
            $table->foreignId('current_category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->unsignedInteger('timer_seconds')->default(20);
            $table->timestamp('timer_ends_at')->nullable();
            $table->boolean('is_timer_running')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('auction_states');
        Schema::dropIfExists('bids');
        Schema::dropIfExists('players');
        Schema::dropIfExists('teams');
        Schema::dropIfExists('categories');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('role');
        });
    }
};
