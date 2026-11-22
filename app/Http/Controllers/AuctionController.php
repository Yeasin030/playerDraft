<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Player;
use App\Models\Team;
use App\Models\User;
use App\Services\AuctionService;
use DomainException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class AuctionController extends Controller
{
    public function __construct(
        protected AuctionService $auctionService
    ) {}

    /**
     * Main live auction arena view (high-contrast monochrome broadcast theme).
     */
    public function index(Request $request): Response
    {
        $payload = $this->auctionService->getAuctionPayload($request->user());

        return Inertia::render('Auction/Index', [
            'auction' => $payload,
        ]);
    }

    /**
     * Audience / Projector Big-Screen Broadcast View.
     */
    public function audience(Request $request): Response
    {
        $payload = $this->auctionService->getAuctionPayload($request->user());

        return Inertia::render('Auction/Audience', [
            'auction' => $payload,
        ]);
    }

    /**
     * Submit real-time bid.
     */
    public function bid(Request $request): JsonResponse|RedirectResponse
    {
        $request->validate([
            'player_id' => 'required|integer|exists:players,id',
            'team_id' => 'nullable|integer|exists:teams,id',
        ]);

        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Unauthenticated.'], 401);
        }

        try {
            $result = $this->auctionService->placeBid(
                user: $user,
                playerId: (int) $request->input('player_id'),
                teamId: $request->input('team_id') ? (int) $request->input('team_id') : null
            );

            if ($request->wantsJson()) {
                return response()->json($result);
            }

            return back()->with('success', 'Bid placed successfully!');
        } catch (DomainException $e) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage(),
                ], 422);
            }

            return back()->withErrors(['bid' => $e->getMessage()]);
        }
    }

    /**
     * Admin: Bring player to auction stage.
     */
    public function bringToStage(Request $request): JsonResponse|RedirectResponse
    {
        $this->authorizeAdmin($request);

        $request->validate([
            'player_id' => 'required|integer|exists:players,id',
        ]);

        try {
            $player = $this->auctionService->bringPlayerToStage((int) $request->input('player_id'));

            if ($request->wantsJson()) {
                return response()->json(['success' => true, 'player' => $player]);
            }

            return back()->with('success', "{$player->name} is now on stage!");
        } catch (DomainException $e) {
            return back()->withErrors(['stage' => $e->getMessage()]);
        }
    }

    /**
     * Admin: Hammer down / Sell player to highest bidder.
     */
    public function sell(Request $request): JsonResponse|RedirectResponse
    {
        $this->authorizeAdmin($request);

        $request->validate([
            'player_id' => 'required|integer|exists:players,id',
        ]);

        try {
            $result = $this->auctionService->sellPlayer((int) $request->input('player_id'));

            if ($request->wantsJson()) {
                return response()->json($result);
            }

            return back()->with('success', 'Player sold successfully!');
        } catch (DomainException $e) {
            return back()->withErrors(['sell' => $e->getMessage()]);
        }
    }

    /**
     * Admin: Mark player as unsold.
     */
    public function unsold(Request $request): JsonResponse|RedirectResponse
    {
        $this->authorizeAdmin($request);

        $request->validate([
            'player_id' => 'required|integer|exists:players,id',
        ]);

        try {
            $player = $this->auctionService->markUnsold((int) $request->input('player_id'));

            if ($request->wantsJson()) {
                return response()->json(['success' => true, 'player' => $player]);
            }

            return back()->with('success', "{$player->name} marked as Unsold.");
        } catch (DomainException $e) {
            return back()->withErrors(['unsold' => $e->getMessage()]);
        }
    }

    /**
     * Admin: Sync countdown timer.
     */
    public function syncTimer(Request $request): JsonResponse
    {
        $this->authorizeAdmin($request);

        $request->validate([
            'seconds' => 'required|integer|min:0|max:120',
            'is_running' => 'required|boolean',
        ]);

        $this->auctionService->syncTimer(
            seconds: (int) $request->input('seconds'),
            isRunning: (bool) $request->input('is_running')
        );

        return response()->json(['success' => true]);
    }

    /**
     * Admin: Reset full auction to fresh initial state.
     */
    public function reset(Request $request): JsonResponse|RedirectResponse
    {
        $this->authorizeAdmin($request);

        $this->auctionService->resetAuction();

        if ($request->wantsJson()) {
            return response()->json(['success' => true]);
        }

        return back()->with('success', 'Auction successfully reset to initial state.');
    }

    /**
     * Teams & Squads Overview view.
     */
    public function teams(Request $request): Response
    {
        $teams = Team::with(['players.category', 'manager'])->get();
        $categories = Category::orderBy('sort_order')->get();

        return Inertia::render('Teams/Index', [
            'teams' => $teams,
            'categories' => $categories,
            'auth_user' => $request->user(),
        ]);
    }

    /**
     * Players Directory & Catalog view.
     */
    public function players(Request $request): Response
    {
        $categories = Category::orderBy('sort_order')->get();
        $players = Player::with(['category', 'soldToTeam'])
            ->orderBy('category_id')
            ->orderBy('stage_order')
            ->get();

        return Inertia::render('Players/Index', [
            'categories' => $categories,
            'players' => $players,
            'auth_user' => $request->user(),
        ]);
    }

    /**
     * Instant Role / Team Switcher for seamless testing and demonstration.
     */
    public function switchUser(Request $request, int $userId): RedirectResponse
    {
        $targetUser = User::findOrFail($userId);
        Auth::login($targetUser);

        return redirect()->back()->with('success', "Switched identity to {$targetUser->name} ({$targetUser->role})");
    }

    private function authorizeAdmin(Request $request): void
    {
        $user = $request->user();
        if (!$user || !$user->isAdmin()) {
            abort(403, 'Unauthorized. Chief Auctioneer (ADMIN) access required.');
        }
    }
}

