<?php

use App\Http\Controllers\AuctionController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

// Public Live Auction Arena & Projector Screen
Route::get('/', [AuctionController::class, 'index'])->name('auction.index');
Route::get('/auction/state', [AuctionController::class, 'state'])->name('auction.state');
Route::get('/audience', [AuctionController::class, 'audience'])->name('auction.audience');
Route::get('/broadcast', [AuctionController::class, 'audience'])->name('auction.broadcast');
Route::get('/projector', [AuctionController::class, 'audience'])->name('auction.projector');
Route::get('/dashboard', [AuctionController::class, 'index'])->middleware(['auth'])->name('dashboard');
Route::get('/teams', [AuctionController::class, 'teams'])->name('teams.index');
Route::get('/players', [AuctionController::class, 'players'])->name('players.index');

// Quick Identity Switcher for Demo / Testing
Route::post('/switch-user/{userId}', [AuctionController::class, 'switchUser'])->name('user.switch');

// Protected Auction Actions
Route::middleware('auth')->group(function () {
    Route::post('/auction/bid', [AuctionController::class, 'bid'])->name('auction.bid');
    Route::post('/auction/stage', [AuctionController::class, 'bringToStage'])->name('auction.stage');
    Route::post('/auction/sell', [AuctionController::class, 'sell'])->name('auction.sell');
    Route::post('/auction/unsold', [AuctionController::class, 'unsold'])->name('auction.unsold');
    Route::post('/auction/timer', [AuctionController::class, 'syncTimer'])->name('auction.timer');
    Route::post('/auction/reset', [AuctionController::class, 'reset'])->name('auction.reset');

    // Admin Team Management
    Route::post('/teams', [AuctionController::class, 'storeTeam'])->name('teams.store');
    Route::match(['put', 'post'], '/teams/{id}', [AuctionController::class, 'updateTeam'])->name('teams.update');
    Route::delete('/teams/{id}', [AuctionController::class, 'deleteTeam'])->name('teams.destroy');

    // Admin Player Management
    Route::post('/players', [AuctionController::class, 'storePlayer'])->name('players.store');
    Route::match(['put', 'post'], '/players/{id}', [AuctionController::class, 'updatePlayer'])->name('players.update');
    Route::delete('/players/{id}', [AuctionController::class, 'deletePlayer'])->name('players.destroy');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
