<?php

namespace Tests\Feature;

use App\Models\AuctionState;
use App\Models\Category;
use App\Models\Player;
use App\Models\Team;
use App\Models\User;
use App\Services\AuctionService;
use DomainException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AuctionBiddingTest extends TestCase
{
    use RefreshDatabase;

    protected AuctionService $auctionService;
    protected User $admin;
    protected User $managerDhaka;
    protected User $managerChittagong;
    protected Team $teamDhaka;
    protected Team $teamChittagong;
    protected array $categories = [];
    protected Player $playerA1;
    protected Player $playerA2;
    protected Player $playerB1;

    protected function setUp(): void
    {
        parent::setUp();

        $this->auctionService = app(AuctionService::class);

        // 1. Create Admin
        $this->admin = User::factory()->create([
            'name' => 'Auctioneer Admin',
            'email' => 'admin@test.local',
            'role' => 'ADMIN',
        ]);

        // 2. Create Managers & Teams
        $this->managerDhaka = User::factory()->create([
            'name' => 'Dhaka Manager',
            'email' => 'dhaka@test.local',
            'role' => 'MANAGER',
        ]);

        $this->teamDhaka = Team::create([
            'name' => 'Dhaka Dynamites',
            'short_code' => 'DD',
            'color' => '#3b82f6',
            'total_budget' => 5000,
            'spent_budget' => 0,
            'manager_id' => $this->managerDhaka->id,
        ]);

        $this->managerChittagong = User::factory()->create([
            'name' => 'Chittagong Manager',
            'email' => 'ctg@test.local',
            'role' => 'MANAGER',
        ]);

        $this->teamChittagong = Team::create([
            'name' => 'Chittagong Vikings',
            'short_code' => 'CV',
            'color' => '#ef4444',
            'total_budget' => 5000,
            'spent_budget' => 0,
            'manager_id' => $this->managerChittagong->id,
        ]);

        // 3. Create all 9 Categories A to I with exact base prices
        $basePrices = [
            'A' => 500,
            'B' => 450,
            'C' => 400,
            'D' => 350,
            'E' => 300,
            'F' => 250,
            'G' => 200,
            'H' => 150,
            'I' => 100,
        ];

        $sort = 1;
        foreach ($basePrices as $code => $base) {
            $this->categories[$code] = Category::create([
                'name' => "Category {$code}",
                'code' => $code,
                'sort_order' => $sort++,
                'base_price' => $base,
                'opening_bid' => $base + 50,
            ]);
        }

        // 4. Create Players
        $this->playerA1 = Player::create([
            'category_id' => $this->categories['A']->id,
            'name' => 'Player A1',
            'role' => 'All-Rounder',
            'status' => 'UPCOMING',
            'stage_order' => 1,
        ]);

        $this->playerA2 = Player::create([
            'category_id' => $this->categories['A']->id,
            'name' => 'Player A2',
            'role' => 'Batsman',
            'status' => 'UPCOMING',
            'stage_order' => 2,
        ]);

        $this->playerB1 = Player::create([
            'category_id' => $this->categories['B']->id,
            'name' => 'Player B1',
            'role' => 'Bowler',
            'status' => 'UPCOMING',
            'stage_order' => 3,
        ]);

        AuctionState::create([
            'id' => 1,
            'status' => 'IDLE',
            'current_player_id' => null,
            'current_category_id' => $this->categories['A']->id,
            'timer_seconds' => 20,
            'is_timer_running' => false,
        ]);
    }

    /**
     * Test Dynamic Max-Bid Guard Calculation:
     * Budget: 5000 TK.
     * All 9 categories unfilled.
     * In Category A (Base 500):
     * Reserve for other 8 categories (B to I) = 450+400+350+300+250+200+150+100 = 2,200 TK.
     * Dynamic Max Bid = 5,000 - 2,200 = 2,800 TK.
     */
    public function test_dynamic_max_bid_guard_calculation_initial_state(): void
    {
        $guard = $this->teamDhaka->calculateDynamicMaxBid($this->categories['A']);

        $this->assertEquals(5000, $guard['remaining_budget']);
        $this->assertEquals(2200, $guard['required_reserve']);
        $this->assertEquals(2800, $guard['max_bid']);
        $this->assertTrue($guard['eligible']);
        $this->assertFalse($guard['already_has_category']);
    }

    /**
     * Test Opening Bid starts at base_price + 50.
     */
    public function test_first_bid_opens_at_base_price_plus_fifty(): void
    {
        $this->auctionService->bringPlayerToStage($this->playerA1->id);

        $result = $this->auctionService->placeBid($this->managerDhaka, $this->playerA1->id);

        $this->assertTrue($result['success']);
        $this->assertEquals(550, $result['bid']->amount); // 500 base + 50
        $this->assertEquals($this->teamDhaka->id, $this->playerA1->fresh()->current_highest_bidder_id);
        $this->assertEquals(550, $this->playerA1->fresh()->current_bid);
    }

    /**
     * Test Bid Increment is +50 TK.
     */
    public function test_subsequent_bid_increments_by_fifty(): void
    {
        $this->auctionService->bringPlayerToStage($this->playerA1->id);

        // First bid by Dhaka: 550
        $this->auctionService->placeBid($this->managerDhaka, $this->playerA1->id);

        // Second bid by Chittagong: 550 + 50 = 600
        $result = $this->auctionService->placeBid($this->managerChittagong, $this->playerA1->id);

        $this->assertTrue($result['success']);
        $this->assertEquals(600, $result['bid']->amount);
        $this->assertEquals($this->teamChittagong->id, $this->playerA1->fresh()->current_highest_bidder_id);
    }

    /**
     * Test Self-Bid Prevention:
     * A team cannot bid against itself when it is currently the highest bidder.
     */
    public function test_self_bid_prevention_rejects_duplicate_bids(): void
    {
        $this->auctionService->bringPlayerToStage($this->playerA1->id);

        // Dhaka bids 550
        $this->auctionService->placeBid($this->managerDhaka, $this->playerA1->id);

        // Dhaka tries to bid again immediately
        $this->expectException(DomainException::class);
        $this->expectExceptionMessage('already the highest bidder');

        $this->auctionService->placeBid($this->managerDhaka, $this->playerA1->id);
    }

    /**
     * Test One Player Per Category Rule:
     * Once a team wins a player in Category A, it is locked out from bidding on other players in Category A.
     */
    public function test_one_player_per_category_rule_locks_out_winning_team(): void
    {
        // 1. Dhaka wins Player A1
        $this->auctionService->bringPlayerToStage($this->playerA1->id);
        $this->auctionService->placeBid($this->managerDhaka, $this->playerA1->id);
        $this->auctionService->sellPlayer($this->playerA1->id);

        $this->assertEquals('SOLD', $this->playerA1->fresh()->status);
        $this->assertEquals($this->teamDhaka->id, $this->playerA1->fresh()->sold_to_team_id);
        $this->assertEquals(550, $this->teamDhaka->fresh()->spent_budget);

        // 2. Bring Player A2 (also Category A) to stage
        $this->auctionService->bringPlayerToStage($this->playerA2->id);

        // 3. Dhaka attempts to bid on Player A2 -> MUST BE REJECTED!
        $this->expectException(DomainException::class);
        $this->expectExceptionMessage('already won a player in Category A');

        $this->auctionService->placeBid($this->managerDhaka, $this->playerA2->id);
    }

    /**
     * Test Dynamic Max-Bid Guard Prevents Overspending:
     * If team has spent 2,750 TK on earlier players, its remaining budget is 2,250 TK.
     * For Category B (needs C..I reserve = 1,750 TK), Max Bid is 500 TK.
     * If current bid is 500 TK, next bid of 550 TK must be blocked.
     */
    public function test_dynamic_max_bid_guard_blocks_overbidding(): void
    {
        // Give Dhaka 2,750 TK spent budget
        $this->teamDhaka->update(['spent_budget' => 2750]); // Remaining = 2,250 TK
        $this->teamDhaka->refresh();

        // For Category B, other unfilled categories are A, C, D, E, F, G, H, I.
        // But suppose team already has player in A:
        $this->playerA1->update([
            'status' => 'SOLD',
            'sold_to_team_id' => $this->teamDhaka->id,
            'sold_price' => 2750,
        ]);

        // Now for Category B: other unfilled are C, D, E, F, G, H, I.
        // Sum of C..I = 400 + 350 + 300 + 250 + 200 + 150 + 100 = 1,750 TK.
        // Remaining = 2,250 TK.
        // MaxBid in Cat B = 2,250 - 1,750 = 500 TK!
        $guard = $this->teamDhaka->calculateDynamicMaxBid($this->categories['B']);
        $this->assertEquals(500, $guard['max_bid']);

        $this->auctionService->bringPlayerToStage($this->playerB1->id);

        // Opening bid for Cat B is 500 TK (450 base + 50). 500 <= 500, so first bid is allowed!
        $this->auctionService->placeBid($this->managerDhaka, $this->playerB1->id);

        // Chittagong bids 550 TK
        $this->auctionService->placeBid($this->managerChittagong, $this->playerB1->id);

        // Next bid for Dhaka would be 600 TK, but Dhaka's max bid is 500 TK -> REJECTED!
        $this->expectException(DomainException::class);
        $this->expectExceptionMessage('exceeds dynamic max bid limit');

        $this->auctionService->placeBid($this->managerDhaka, $this->playerB1->id);
    }

    /**
     * Test Reset Auction resets all state safely without transaction errors.
     */
    public function test_auction_reset_clears_all_bids_and_restores_state(): void
    {
        $this->auctionService->bringPlayerToStage($this->playerA1->id);
        $this->auctionService->placeBid($this->managerDhaka, $this->playerA1->id);
        $this->auctionService->sellPlayer($this->playerA1->id);

        $this->assertEquals(1, \App\Models\Bid::count());
        $this->assertEquals('SOLD', $this->playerA1->fresh()->status);
        $this->assertEquals(550, $this->teamDhaka->fresh()->spent_budget);

        $this->auctionService->resetAuction();

        $this->assertEquals(0, \App\Models\Bid::count());
        $this->assertEquals('UPCOMING', $this->playerA1->fresh()->status);
        $this->assertEquals(0, $this->teamDhaka->fresh()->spent_budget);
        $this->assertEquals('IDLE', AuctionState::current()->status);
    }

    /**
     * Test Reset Auction via HTTP POST /auction/reset as Admin.
     */
    public function test_reset_auction_via_http_post(): void
    {
        $response = $this->actingAs($this->admin)->post('/auction/reset');

        $response->assertRedirect();
        $this->assertEquals('IDLE', AuctionState::current()->status);
    }

    /**
     * Test Admin can create a player category-wise.
     */
    public function test_admin_can_add_player_category_wise(): void
    {
        $response = $this->actingAs($this->admin)->post('/players', [
            'name' => 'Custom Superstar',
            'category_id' => $this->categories['A']->id,
            'role' => 'All-Rounder',
            'batting_style' => 'Right-hand bat',
            'bowling_style' => 'Right-arm fast',
            'jersey_number' => 99,
            'matches_played' => 100,
            'runs' => 3000,
            'batting_average' => 35.5,
            'strike_rate' => 140.0,
            'wickets' => 120,
            'economy_rate' => 7.2,
        ]);

        $response->assertRedirect();

        $player = Player::where('name', 'Custom Superstar')->first();
        $this->assertNotNull($player);
        $this->assertEquals($this->categories['A']->id, $player->category_id);
        $this->assertEquals('UPCOMING', $player->status);
        $this->assertEquals('All-Rounder', $player->role);
    }

    /**
     * Test Non-Admin cannot add a player.
     */
    public function test_non_admin_cannot_add_player(): void
    {
        $response = $this->actingAs($this->managerDhaka)->post('/players', [
            'name' => 'Unauthorized Player',
            'category_id' => $this->categories['A']->id,
            'role' => 'Batsman',
        ]);

        $response->assertForbidden();
        $this->assertNull(Player::where('name', 'Unauthorized Player')->first());
    }

    /**
     * Test Admin can update an existing player.
     */
    public function test_admin_can_update_player(): void
    {
        $response = $this->actingAs($this->admin)->put("/players/{$this->playerA1->id}", [
            'name' => 'Player A1 Renamed',
            'category_id' => $this->categories['B']->id,
            'role' => 'Batsman',
            'batting_style' => 'Left-hand bat',
            'bowling_style' => 'Right-arm offbreak',
            'jersey_number' => 10,
        ]);

        $response->assertRedirect();

        $updated = $this->playerA1->fresh();
        $this->assertEquals('Player A1 Renamed', $updated->name);
        $this->assertEquals($this->categories['B']->id, $updated->category_id);
        $this->assertEquals('Batsman', $updated->role);
    }

    /**
     * Test Admin can delete an upcoming player.
     */
    public function test_admin_can_delete_upcoming_player(): void
    {
        $playerId = $this->playerA2->id;

        $response = $this->actingAs($this->admin)->delete("/players/{$playerId}");

        $response->assertRedirect();
        $this->assertNull(Player::find($playerId));
    }

    /**
     * Test Admin can create and update a player with image upload and URL.
     */
    public function test_admin_can_add_and_update_player_with_image_upload(): void
    {
        Storage::fake('public');

        $imageFile = UploadedFile::fake()->image('superstar.jpg', 300, 300);

        // 1. Create with uploaded file
        $response = $this->actingAs($this->admin)->post('/players', [
            'name' => 'Photo Star',
            'category_id' => $this->categories['A']->id,
            'role' => 'Batsman',
            'image' => $imageFile,
        ]);

        $response->assertRedirect();
        $player = Player::where('name', 'Photo Star')->first();
        $this->assertNotNull($player);
        $this->assertNotNull($player->image_url);
        $this->assertStringStartsWith('/storage/player-images/', $player->image_url);

        $relativePath = str_replace('/storage/', '', $player->image_url);
        Storage::disk('public')->assertExists($relativePath);

        // 2. Update with new image file
        $newFile = UploadedFile::fake()->image('superstar_new.png', 300, 300);
        $responseUpdate = $this->actingAs($this->admin)->post("/players/{$player->id}", [
            '_method' => 'PUT',
            'name' => 'Photo Star Updated',
            'category_id' => $this->categories['A']->id,
            'role' => 'All-Rounder',
            'image' => $newFile,
        ]);

        $responseUpdate->assertRedirect();
        $player->refresh();
        $this->assertEquals('Photo Star Updated', $player->name);
        $this->assertEquals('All-Rounder', $player->role);
        $this->assertStringStartsWith('/storage/player-images/', $player->image_url);

        $newRelativePath = str_replace('/storage/', '', $player->image_url);
        Storage::disk('public')->assertExists($newRelativePath);
    }

    /**
     * Test Admin can create a new team with dedicated manager.
     */
    public function test_admin_can_create_team(): void
    {
        $response = $this->actingAs($this->admin)->post('/teams', [
            'name' => 'Sylhet Strikers',
            'short_code' => 'SS',
            'color' => '#10b981',
            'total_budget' => 5000,
            'manager_name' => 'Sylhet Manager',
            'manager_email' => 'sylhet@test.local',
            'manager_password' => 'secret123',
        ]);

        $response->assertRedirect();

        $team = Team::where('short_code', 'SS')->first();
        $this->assertNotNull($team);
        $this->assertEquals('Sylhet Strikers', $team->name);
        $this->assertEquals('#10b981', $team->color);
        $this->assertEquals(5000, $team->total_budget);
        $this->assertEquals(0, $team->spent_budget);

        $manager = User::where('email', 'sylhet@test.local')->first();
        $this->assertNotNull($manager);
        $this->assertEquals('MANAGER', $manager->role);
        $this->assertEquals('Sylhet Manager', $manager->name);
        $this->assertEquals($manager->id, $team->manager_id);
    }

    /**
     * Test Admin can update an existing team and manager info.
     */
    public function test_admin_can_update_team(): void
    {
        $response = $this->actingAs($this->admin)->put("/teams/{$this->teamDhaka->id}", [
            'name' => 'Dhaka Dominators',
            'short_code' => 'DDOM',
            'color' => '#6366f1',
            'total_budget' => 6000,
            'manager_name' => 'Updated Dhaka Manager',
            'manager_email' => 'dhaka.updated@test.local',
        ]);

        $response->assertRedirect();

        $updatedTeam = $this->teamDhaka->fresh();
        $this->assertEquals('Dhaka Dominators', $updatedTeam->name);
        $this->assertEquals('DDOM', $updatedTeam->short_code);
        $this->assertEquals('#6366f1', $updatedTeam->color);
        $this->assertEquals(6000, $updatedTeam->total_budget);

        $updatedManager = $updatedTeam->manager;
        $this->assertEquals('Updated Dhaka Manager', $updatedManager->name);
        $this->assertEquals('dhaka.updated@test.local', $updatedManager->email);
    }

    /**
     * Test Admin cannot delete a team that already has drafted players.
     */
    public function test_admin_cannot_delete_team_with_players(): void
    {
        // Assign a player to teamDhaka
        $this->playerA1->update([
            'status' => 'SOLD',
            'sold_to_team_id' => $this->teamDhaka->id,
            'sold_price' => 600,
        ]);

        $response = $this->actingAs($this->admin)->delete("/teams/{$this->teamDhaka->id}");

        $response->assertSessionHasErrors(['error']);
        $this->assertNotNull(Team::find($this->teamDhaka->id));
    }

    /**
     * Test Admin can delete an empty team without players.
     */
    public function test_admin_can_delete_empty_team(): void
    {
        $teamId = $this->teamChittagong->id;
        $managerId = $this->teamChittagong->manager_id;

        $response = $this->actingAs($this->admin)->delete("/teams/{$teamId}");

        $response->assertRedirect();
        $this->assertNull(Team::find($teamId));
        $this->assertNull(User::find($managerId));
    }

    /**
     * Test Non-Admin cannot create, update, or delete teams.
     */
    public function test_non_admin_cannot_manage_teams(): void
    {
        // 1. Cannot create
        $resCreate = $this->actingAs($this->managerDhaka)->post('/teams', [
            'name' => 'Hacker Team',
            'short_code' => 'HT',
            'color' => '#000000',
            'total_budget' => 5000,
            'manager_name' => 'Hacker',
            'manager_email' => 'hacker@test.local',
        ]);
        $resCreate->assertForbidden();

        // 2. Cannot update
        $resUpdate = $this->actingAs($this->managerDhaka)->put("/teams/{$this->teamChittagong->id}", [
            'name' => 'Compromised Team',
            'short_code' => 'CT',
            'color' => '#000000',
            'total_budget' => 1000,
            'manager_name' => 'Chittagong Manager',
            'manager_email' => 'ctg@test.local',
        ]);
        $resUpdate->assertForbidden();

        // 3. Cannot delete
        $resDelete = $this->actingAs($this->managerDhaka)->delete("/teams/{$this->teamChittagong->id}");
        $resDelete->assertForbidden();
    }

    /**
     * Test Admin can create and update a team with custom logo file or URL.
     */
    public function test_admin_can_create_and_update_team_with_logo(): void
    {
        Storage::fake('public');

        // 1. Create with uploaded logo file
        $file = UploadedFile::fake()->image('khulna_logo.png', 200, 200);

        $response = $this->actingAs($this->admin)->post('/teams', [
            'name' => 'Khulna Kings',
            'short_code' => 'KK',
            'color' => '#f59e0b',
            'total_budget' => 5000,
            'manager_name' => 'Khulna Boss',
            'manager_email' => 'kk@test.local',
            'manager_password' => 'secret123',
            'logo' => $file,
        ]);

        $response->assertRedirect();

        $team = Team::where('short_code', 'KK')->first();
        $this->assertNotNull($team);
        $this->assertNotNull($team->logo);
        $this->assertStringStartsWith('/storage/team-logos/', $team->logo);

        // Check storage has the file
        $relativePath = str_replace('/storage/', '', $team->logo);
        Storage::disk('public')->assertExists($relativePath);

        // 2. Update with URL
        $responseUpdate = $this->actingAs($this->admin)->post("/teams/{$team->id}", [
            '_method' => 'PUT',
            'name' => 'Khulna Kings Updated',
            'short_code' => 'KKU',
            'color' => '#10b981',
            'total_budget' => 5000,
            'manager_name' => 'Khulna Boss Updated',
            'manager_email' => 'kk.updated@test.local',
            'logo_url' => '/storage/team-logos/kt.svg',
        ]);

        $responseUpdate->assertRedirect();
        $team->refresh();
        $this->assertEquals('/storage/team-logos/kt.svg', $team->logo);
        $this->assertEquals('Khulna Kings Updated', $team->name);
    }
}

