import React, { useState, useEffect, useRef } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import BroadcastPlayerCard from '@/Components/BroadcastPlayerCard';
import { sound } from '@/Components/SoundEffects';
import confetti from 'canvas-confetti';
import { 
    Gavel, 
    Clock, 
    ArrowUpRight, 
    AlertCircle, 
    CheckCircle2, 
    XCircle, 
    RotateCcw, 
    Play, 
    Pause, 
    ChevronRight, 
    TrendingUp, 
    Shield, 
    Users, 
    Lock, 
    Sparkles,
    Flame,
    Zap,
    Award
} from 'lucide-react';

export default function AuctionIndex({ auction }) {
    const { auth } = usePage().props;
    const currentUser = auth?.user;

    // Local state synchronized with backend + Echo
    const [state, setState] = useState(auction.state);
    const [currentPlayer, setCurrentPlayer] = useState(auction.current_player);
    const [currentCategory, setCurrentCategory] = useState(auction.current_category);
    const [categories, setCategories] = useState(auction.categories || []);
    const [teams, setTeams] = useState(auction.teams || []);
    const [recentBids, setRecentBids] = useState(auction.recent_bids || []);
    const [upcomingPlayers, setUpcomingPlayers] = useState(auction.upcoming_players || []);
    const [stats, setStats] = useState(auction.stats || {});
    const [timerSeconds, setTimerSeconds] = useState(auction.state.timer_seconds || 20);
    const [isTimerRunning, setIsTimerRunning] = useState(auction.state.is_timer_running || false);
    const [isBidding, setIsBidding] = useState(false);
    const [selectedAdminTeam, setSelectedAdminTeam] = useState(teams[0]?.id || '');
    const [notification, setNotification] = useState(null);
    const [resetModalOpen, setResetModalOpen] = useState(false);

    // Timer interval ref
    const timerRef = useRef(null);

    // Show temporary notification toast
    const showNotification = (msg, type = 'info') => {
        setNotification({ msg, type });
        setTimeout(() => setNotification(null), 4000);
    };

    // Real-Time WebSockets Listener using Laravel Echo
    useEffect(() => {
        if (!window.Echo) return;

        const channel = window.Echo.channel('auction');

        // 1. Bid Placed
        channel.listen('.bid.placed', (e) => {
            sound.playBid();
            setCurrentPlayer((prev) => {
                if (!prev || prev.id !== e.playerId) return prev;
                return {
                    ...prev,
                    current_bid: e.amount,
                    next_bid_amount: e.nextBidAmount,
                    current_highest_bidder: {
                        id: e.teamId,
                        name: e.teamName,
                        short_code: e.teamShortCode,
                        color: e.teamColor,
                        logo: e.teamLogo,
                    },
                };
            });

            // Update teams summary
            if (e.teamsSummary) {
                setTeams(e.teamsSummary);
            }

            // Append to recent bids
            setRecentBids((prev) => [
                {
                    id: Date.now(),
                    amount: e.amount,
                    bid_count: e.bidCount,
                    team_id: e.teamId,
                    team_name: e.teamName,
                    team_short_code: e.teamShortCode,
                    team_color: e.teamColor,
                    team_logo: e.teamLogo,
                    created_at: e.timestamp,
                },
                ...prev.slice(0, 14),
            ]);

            // Reset timer locally to 20s
            setTimerSeconds(20);
            setIsTimerRunning(true);
        });

        // 2. Player Brought To Stage
        channel.listen('.player.stage_changed', (e) => {
            setCurrentPlayer(e.player);
            setCurrentCategory(e.category);
            setState(e.auctionState);
            setTimerSeconds(e.auctionState.timer_seconds || 20);
            setIsTimerRunning(e.auctionState.is_timer_running);
            if (e.teamsSummary) setTeams(e.teamsSummary);
            setRecentBids([]);
            showNotification(`${e.player?.name} is on stage!`, 'success');
        });

        // 3. Player Sold
        channel.listen('.player.sold', (e) => {
            sound.playSold();
            try {
                confetti({
                    particleCount: 100,
                    spread: 70,
                    origin: { y: 0.6 },
                });
            } catch (err) {}

            setCurrentPlayer(null);
            setIsTimerRunning(false);
            if (e.teamsSummary) setTeams(e.teamsSummary);
            showNotification(`SOLD! ${e.playerName} sold to ${e.teamName} for ${e.soldPrice} TK!`, 'success');

            // Refresh upcoming players
            router.reload({ only: ['auction'], preserveScroll: true });
        });

        // 4. Player Unsold
        channel.listen('.player.unsold', (e) => {
            sound.playUnsold();
            setCurrentPlayer(null);
            setIsTimerRunning(false);
            if (e.teamsSummary) setTeams(e.teamsSummary);
            showNotification(`${e.playerName} went UNSOLD.`, 'warning');
            router.reload({ only: ['auction'], preserveScroll: true });
        });

        // 5. Timer Sync
        channel.listen('.timer.sync', (e) => {
            setTimerSeconds(e.secondsRemaining);
            setIsTimerRunning(e.isRunning);
        });

        // 6. Auction Reset
        channel.listen('.auction.reset', (e) => {
            setCurrentPlayer(null);
            setRecentBids([]);
            if (e.teamsSummary) setTeams(e.teamsSummary);
            showNotification('Auction reset to initial state.', 'info');
            router.reload({ only: ['auction'], preserveScroll: true });
        });

        return () => {
            window.Echo.leaveChannel('auction');
        };
    }, []);

    // Countdown Timer logic
    useEffect(() => {
        if (!isTimerRunning || !currentPlayer) {
            clearInterval(timerRef.current);
            return;
        }

        timerRef.current = setInterval(() => {
            setTimerSeconds((prev) => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    setIsTimerRunning(false);
                    return 0;
                }
                if (prev <= 6 && prev > 1) {
                    sound.playWarningTick();
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timerRef.current);
    }, [isTimerRunning, currentPlayer]);

    // Resolve current user's team data
    const myTeam = currentUser?.is_manager 
        ? teams.find((t) => t.id === currentUser.team?.id) 
        : null;

    // Calculate dynamic guard for myTeam on current player
    const myGuard = myTeam?.guard;
    const nextBidAmount = currentPlayer?.next_bid_amount || currentCategory?.opening_bid || 550;
    const isHighestBidder = currentPlayer?.current_highest_bidder?.id === myTeam?.id;
    const canBid = myTeam && myGuard?.eligible && !isHighestBidder && nextBidAmount <= (myGuard?.max_bid || 0);

    // Place Bid Handler
    const handlePlaceBid = (teamId = null) => {
        if (!currentPlayer || isBidding) return;

        setIsBidding(true);
        router.post(
            route('auction.bid'),
            {
                player_id: currentPlayer.id,
                team_id: teamId || (currentUser?.is_admin ? selectedAdminTeam : myTeam?.id),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsBidding(false);
                },
                onError: (errors) => {
                    setIsBidding(false);
                    showNotification(errors.bid || 'Failed to place bid', 'error');
                },
            }
        );
    };

    // Admin: Bring Player to Stage
    const handleBringToStage = (playerId) => {
        router.post(
            route('auction.stage'),
            { player_id: playerId },
            {
                preserveScroll: true,
                onError: (errors) => showNotification(errors.stage || 'Action failed', 'error'),
            }
        );
    };

    // Admin: Hammer Down / Sell
    const handleSell = () => {
        if (!currentPlayer || !currentPlayer.current_highest_bidder) return;
        router.post(
            route('auction.sell'),
            { player_id: currentPlayer.id },
            {
                preserveScroll: true,
                onError: (errors) => showNotification(errors.sell || 'Action failed', 'error'),
            }
        );
    };

    // Admin: Mark Unsold
    const handleUnsold = () => {
        if (!currentPlayer) return;
        router.post(
            route('auction.unsold'),
            { player_id: currentPlayer.id },
            {
                preserveScroll: true,
                onError: (errors) => showNotification(errors.unsold || 'Action failed', 'error'),
            }
        );
    };

    // Admin: Reset Auction
    const handleResetAuction = () => {
        setResetModalOpen(false);
        router.post(
            route('auction.reset'),
            {},
            {
                preserveScroll: true,
                onSuccess: () => showNotification('Auction reset!', 'info'),
            }
        );
    };

    return (
        <div className="min-h-screen bg-[#070312] text-slate-100 flex flex-col font-sans selection:bg-purple-600 selection:text-white relative">
            {/* Subtle background purple ambient glow */}
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(147,51,234,0.15),transparent)] pointer-events-none z-0" />
            
            <Head title="Live Cricket Auction Arena" />

            {/* Top Navigation */}
            <Navbar />

            {/* Floating Notification */}
            {notification && (
                <div className="fixed top-20 right-6 z-50 animate-bounce">
                    <div className={`px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium flex items-center space-x-2.5 backdrop-blur-md ${
                        notification.type === 'success' 
                            ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200' 
                            : notification.type === 'error'
                            ? 'bg-rose-950/90 border-rose-500/50 text-rose-200'
                            : 'bg-purple-950/90 border-purple-500/40 text-purple-200'
                    }`}>
                        <Sparkles className="w-4 h-4 text-current" />
                        <span>{notification.msg}</span>
                    </div>
                </div>
            )}

            {/* Categories Progression Ribbon */}
            <div className="bg-[#0b041a]/90 border-b border-purple-500/20 px-4 py-2.5 overflow-x-auto scrollbar-none relative z-10">
                <div className="max-w-7xl mx-auto flex items-center justify-between min-w-[760px] space-x-2">
                    {categories.map((cat) => {
                        const isActive = currentCategory?.id === cat.id;
                        const isDone = (cat.sold_count || 0) >= 6;
                        return (
                            <div
                                key={cat.id}
                                className={`flex-1 px-3 py-2 rounded-lg border transition-all text-center ${
                                    isActive
                                        ? 'bg-gradient-to-br from-purple-900/80 to-indigo-950/90 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.35)] ring-1 ring-purple-400'
                                        : isDone
                                        ? 'bg-[#100522]/50 border-purple-950 text-purple-400/40'
                                        : 'bg-[#130728]/70 border-purple-900/40 text-purple-200/70 hover:border-purple-600/60'
                                }`}
                            >
                                <div className="flex items-center justify-center space-x-1.5">
                                    <span className="font-mono font-bold text-xs text-white">
                                        CAT {cat.code}
                                    </span>
                                    {isDone && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                                </div>
                                <div className="text-[11px] font-mono tracking-tight text-purple-300 mt-0.5">
                                    {cat.base_price} TK
                                </div>
                                <div className="text-[9px] font-mono text-purple-400/60 uppercase mt-0.5">
                                    {cat.sold_count || 0}/6 Sold
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Main Stage Grid */}
            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                    {/* Left Column: Active Player Spotlight & Live Bid Arena (8 cols) */}
                    <div className="lg:col-span-8 space-y-6">
                        {currentPlayer ? (
                            <div className="space-y-4">
                                {/* IPL Broadcast Style Professional Player Card */}
                                <BroadcastPlayerCard 
                                    player={currentPlayer} 
                                    timerSeconds={timerSeconds} 
                                    variant="standard" 
                                />

                                {/* Live Stage Status Strip (Countdown Bar & Next Bid info) */}
                                <div className="bg-[#0f0622] rounded-xl border border-purple-500/25 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono shadow-[0_4px_25px_rgba(15,6,34,0.8)]">
                                    <div className="flex items-center space-x-3 w-full sm:w-auto">
                                        <Clock className="w-5 h-5 text-fuchsia-400 flex-shrink-0" />
                                        <div className="flex-1">
                                            <div className="text-[10px] uppercase tracking-widest text-purple-400 font-bold">STAGE TIMER (20s)</div>
                                            <div className="text-xs text-purple-300/70">Resets on every valid bid</div>
                                        </div>
                                    </div>
                                    <div className="flex-1 w-full max-w-xs bg-purple-950/80 h-2.5 rounded-full overflow-hidden border border-purple-900/50">
                                        <div 
                                            className={`h-full transition-all duration-1000 ${
                                                timerSeconds <= 5 
                                                    ? 'bg-rose-500 shadow-[0_0_10px_#f43f5e]' 
                                                    : timerSeconds <= 10 
                                                    ? 'bg-amber-400 shadow-[0_0_10px_#fbbf24]' 
                                                    : 'bg-gradient-to-r from-purple-500 via-fuchsia-500 to-indigo-500 shadow-[0_0_10px_#c084fc]'
                                            }`}
                                            style={{ width: `${(timerSeconds / 20) * 100}%` }}
                                        />
                                    </div>
                                    <div className="flex items-center space-x-4 w-full sm:w-auto justify-between sm:justify-end">
                                        <div className={`text-2xl font-black ${
                                            timerSeconds <= 5 ? 'text-rose-500 animate-pulse' : timerSeconds <= 10 ? 'text-amber-400' : 'text-white'
                                        }`}>
                                            {timerSeconds}s
                                        </div>
                                        <div className="text-right pl-4 border-l border-purple-900/60">
                                            <span className="text-[10px] uppercase text-purple-400 block font-bold">NEXT MIN BID</span>
                                            <span className="text-base font-extrabold text-fuchsia-300">
                                                {currentPlayer.next_bid_amount} TK
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Empty Stage / Standby Screen */
                            <div className="bg-[#0f0622] rounded-2xl border border-purple-500/25 p-12 text-center shadow-2xl relative overflow-hidden">
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.1),transparent_70%)] pointer-events-none" />
                                <div className="w-16 h-16 rounded-2xl bg-purple-950/80 border border-purple-700/60 flex items-center justify-center mx-auto mb-4 text-purple-300 shadow-[0_0_20px_rgba(168,85,247,0.3)]">
                                    <Gavel className="w-8 h-8" />
                                </div>
                                <h2 className="text-2xl font-bold font-mono text-white tracking-tight">
                                    AUCTION BLOCK EMPTY
                                </h2>
                                <p className="text-purple-300/70 text-sm max-w-md mx-auto mt-2 font-mono">
                                    Waiting for Chief Auctioneer to bring the next player to the stage.
                                </p>

                                {currentUser?.is_admin && upcomingPlayers.length > 0 && (
                                    <div className="mt-8 pt-6 border-t border-purple-900/60 relative z-10">
                                        <div className="text-xs font-mono uppercase tracking-widest text-purple-400 mb-3 font-bold">
                                            Fast-Track: Nominate Next Player to Stage
                                        </div>
                                        <div className="flex flex-wrap justify-center gap-3">
                                            {upcomingPlayers.slice(0, 4).map((p) => (
                                                <button
                                                    key={p.id}
                                                    onClick={() => handleBringToStage(p.id)}
                                                    className="px-4 py-2 rounded-lg bg-[#180833] hover:bg-purple-900/80 border border-purple-800 hover:border-purple-400 text-xs font-mono text-purple-200 hover:text-white transition-all flex items-center space-x-2 shadow-sm"
                                                >
                                                    <span className="px-1.5 py-0.5 rounded bg-purple-950 text-[10px] text-fuchsia-300 font-bold border border-purple-800">
                                                        {p.category?.code}
                                                    </span>
                                                    <span>{p.name}</span>
                                                    <ChevronRight className="w-3.5 h-3.5 text-purple-400" />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Recent Bids Stream Ticker */}
                        <div className="bg-[#0f0622] rounded-xl border border-purple-500/25 p-5 shadow-xl">
                            <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
                                <div className="flex items-center space-x-2">
                                    <TrendingUp className="w-4 h-4 text-fuchsia-400" />
                                    <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                        Live Bid History Log
                                    </h3>
                                </div>
                                <span className="text-[10px] font-mono text-purple-400/80 font-bold">
                                    {recentBids.length} bids recorded on current player
                                </span>
                            </div>

                            <div className="mt-4 space-y-2 max-h-48 overflow-y-auto pr-1">
                                {recentBids.length > 0 ? (
                                    recentBids.map((b) => (
                                        <div 
                                            key={b.id}
                                            className="flex items-center justify-between p-2.5 rounded-lg bg-[#14072c]/80 border border-purple-900/40 text-xs font-mono hover:bg-purple-950/60 transition-colors"
                                        >
                                            <div className="flex items-center space-x-3">
                                                {b.team_logo ? (
                                                    <img 
                                                        src={b.team_logo} 
                                                        alt={b.team_short_code} 
                                                        className="w-4 h-4 rounded object-contain bg-purple-950 flex-shrink-0"
                                                    />
                                                ) : (
                                                    <span 
                                                        className="w-2.5 h-2.5 rounded-full"
                                                        style={{ backgroundColor: b.team_color }}
                                                    />
                                                )}
                                                <span className="text-purple-400 font-mono text-[11px] font-bold">
                                                    #{b.bid_count}
                                                </span>
                                                <span className="font-bold text-white">
                                                    {b.team_name}
                                                </span>
                                            </div>
                                            <div className="flex items-center space-x-4">
                                                <span className="font-extrabold text-fuchsia-300 text-sm">
                                                    {b.amount} TK
                                                </span>
                                                <span className="text-[10px] text-purple-400/70">
                                                    {new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-6 text-purple-400/60 text-xs font-mono">
                                        No bids in the log for this round.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Terminal Controls & Team Bidding Desk (4 cols) */}
                    <div className="lg:col-span-4 space-y-6">

                        {/* MANAGER BID TERMINAL & DYNAMIC GUARD */}
                        {currentUser?.is_manager ? (
                            <div className="bg-[#0f0622] rounded-2xl border border-purple-500/30 p-6 shadow-2xl space-y-5">
                                <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
                                    <div>
                                        <div className="text-[10px] font-mono uppercase tracking-widest text-purple-400 font-bold">
                                            Team Bidding Terminal
                                        </div>
                                        <h3 className="font-extrabold font-mono text-lg text-white">
                                            {myTeam?.name}
                                        </h3>
                                    </div>
                                    <span 
                                        className="w-3.5 h-3.5 rounded-full shadow-[0_0_8px_currentColor]"
                                        style={{ backgroundColor: myTeam?.color }}
                                    />
                                </div>

                                {/* Budget Breakdown Card */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-[#160733] p-3 rounded-xl border border-purple-900/50">
                                        <div className="text-[10px] uppercase font-mono text-purple-400/80 font-bold">Total Budget</div>
                                        <div className="text-lg font-bold font-mono text-white mt-0.5">5,000 TK</div>
                                    </div>
                                    <div className="bg-[#160733] p-3 rounded-xl border border-purple-900/50">
                                        <div className="text-[10px] uppercase font-mono text-purple-400/80 font-bold">Remaining Budget</div>
                                        <div className="text-lg font-bold font-mono text-fuchsia-300 mt-0.5">
                                            {myTeam?.remaining_budget || 0} TK
                                        </div>
                                    </div>
                                </div>

                                {/* SQUAD PROGRESS: 9 Players (1 per Category A to I) */}
                                <div className="bg-[#160733]/70 p-3.5 rounded-xl border border-purple-900/50 space-y-2">
                                    <div className="flex items-center justify-between text-xs font-mono">
                                        <span className="text-purple-300/80 uppercase tracking-wider text-[10px] font-bold">
                                            Squad Roster Status
                                        </span>
                                        <span className="font-bold text-white">
                                            {myTeam?.squad_count || 0}/9 Players
                                        </span>
                                    </div>
                                    {/* 9 Category Checkboxes */}
                                    <div className="grid grid-cols-9 gap-1 pt-1">
                                        {categories.map((c) => {
                                            const hasCat = myTeam?.drafted_category_codes?.includes(c.code);
                                            const isCurrentCat = currentCategory?.id === c.id;
                                            return (
                                                <div 
                                                    key={c.id} 
                                                    title={`Category ${c.code}: ${hasCat ? 'Filled' : 'Unfilled'}`}
                                                    className={`py-1 text-center rounded text-[10px] font-mono font-bold border transition-colors ${
                                                        hasCat 
                                                            ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-400' 
                                                            : isCurrentCat 
                                                            ? 'bg-purple-900 border-purple-400 text-white shadow-[0_0_8px_#c084fc]' 
                                                            : 'bg-[#0f0622] border-purple-950 text-purple-600'
                                                    }`}
                                                >
                                                    {c.code}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* CRITICAL: DYNAMIC MAX-BID GUARD DISPLAY */}
                                {currentPlayer && (
                                    <div className="bg-[#1b083d]/90 p-4 rounded-xl border border-purple-500/40 space-y-3 shadow-inner">
                                        <div className="flex items-center space-x-1.5 text-xs font-mono text-amber-300 uppercase font-bold tracking-wider">
                                            <Shield className="w-3.5 h-3.5 text-amber-400" />
                                            <span>Dynamic Max-Bid Guard</span>
                                        </div>
                                        <div className="space-y-1.5 text-xs font-mono">
                                            <div className="flex justify-between text-purple-300/80">
                                                <span>Remaining Budget:</span>
                                                <span className="text-white font-bold">{myGuard?.remaining_budget || 0} TK</span>
                                            </div>
                                            <div className="flex justify-between text-purple-300/80">
                                                <span>Mandatory Reserve ({myGuard?.unfilled_category_count || 0} other cats):</span>
                                                <span className="text-amber-400 font-bold">-{myGuard?.required_reserve || 0} TK</span>
                                            </div>
                                            <div className="h-px bg-purple-900/60 my-1" />
                                            <div className="flex justify-between text-sm">
                                                <span className="text-white font-bold">Max Bid Allowed:</span>
                                                <span className="text-fuchsia-300 font-extrabold text-base">
                                                    {myGuard?.max_bid || 0} TK
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-[10px] font-mono text-purple-400/60 leading-tight">
                                            * Formula enforced: You must always retain base prices for all other unfilled categories.
                                        </div>
                                    </div>
                                )}

                                {/* THE BIG BID ACTION BUTTON */}
                                <div className="space-y-2 pt-2">
                                    <button
                                        onClick={() => handlePlaceBid()}
                                        disabled={!canBid || isBidding}
                                        className={`w-full py-4 px-6 rounded-xl font-mono font-black text-lg uppercase tracking-wider transition-all transform flex items-center justify-center space-x-2 shadow-2xl ${
                                            canBid && !isBidding
                                                ? 'bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 hover:from-purple-500 hover:via-fuchsia-500 hover:to-indigo-500 text-white active:scale-[0.98] ring-4 ring-purple-500/30 shadow-[0_0_30px_rgba(168,85,247,0.5)]'
                                                : 'bg-purple-950/40 border border-purple-900/50 text-purple-500/50 cursor-not-allowed'
                                        }`}
                                    >
                                        <Zap className="w-5 h-5" />
                                        <span>
                                            {isBidding 
                                                ? 'TRANSMITTING BID...' 
                                                : canBid 
                                                ? `BID ${nextBidAmount} TK (+50)` 
                                                : 'BID DISABLED'}
                                        </span>
                                    </button>

                                    {/* Clear reason badge if disabled */}
                                    {currentPlayer && !canBid && (
                                        <div className="p-2.5 rounded-xl bg-[#160733] border border-purple-900/60 text-center text-xs font-mono text-purple-300">
                                            {isHighestBidder ? (
                                                <span className="text-emerald-400 flex items-center justify-center space-x-1">
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    <span>You are currently the highest bidder</span>
                                                </span>
                                            ) : myGuard?.already_has_category ? (
                                                <span className="text-amber-400 flex items-center justify-center space-x-1">
                                                    <Lock className="w-3.5 h-3.5" />
                                                    <span>Category {currentPlayer.category_code} already acquired</span>
                                                </span>
                                            ) : nextBidAmount > (myGuard?.max_bid || 0) ? (
                                                <span className="text-rose-400 flex items-center justify-center space-x-1">
                                                    <AlertCircle className="w-3.5 h-3.5" />
                                                    <span>Exceeds Max Allowed Bid ({myGuard?.max_bid} TK)</span>
                                                </span>
                                            ) : (
                                                <span>{myGuard?.reason || 'Bidding unavailable'}</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : null}

                        {/* AUCTIONEER (ADMIN) COMMAND DESK */}
                        {currentUser?.is_admin && (
                            <div className="bg-[#0f0622] rounded-2xl border border-purple-500/30 p-6 shadow-2xl space-y-5">
                                <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
                                    <div className="flex items-center space-x-2">
                                        <Gavel className="w-4 h-4 text-fuchsia-400" />
                                        <h3 className="font-extrabold font-mono text-sm uppercase tracking-widest text-white">
                                            Chief Auctioneer Console
                                        </h3>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-mono text-[10px] font-bold shadow-sm">
                                        ADMIN
                                    </span>
                                </div>

                                {/* Active Stage Actions */}
                                {currentPlayer ? (
                                    <div className="space-y-3">
                                        <div className="text-xs font-mono uppercase tracking-wider text-purple-400 font-bold">
                                            Stage Decision
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                onClick={handleSell}
                                                disabled={!currentPlayer.current_highest_bidder}
                                                className={`py-3 px-4 rounded-xl font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-all ${
                                                    currentPlayer.current_highest_bidder
                                                        ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white shadow-lg shadow-emerald-950 ring-2 ring-emerald-500/40'
                                                        : 'bg-purple-950/40 border border-purple-900/50 text-purple-500/50 cursor-not-allowed'
                                                }`}
                                            >
                                                <Award className="w-4 h-4" />
                                                <span>Hammer: SOLD</span>
                                            </button>

                                            <button
                                                onClick={handleUnsold}
                                                className="py-3 px-4 rounded-xl bg-[#1b082e] hover:bg-rose-950/80 border border-purple-800 hover:border-rose-700 text-rose-300 font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-all shadow-sm"
                                            >
                                                <XCircle className="w-4 h-4" />
                                                <span>Pass: UNSOLD</span>
                                            </button>
                                        </div>

                                        {/* Oral / Live In-Room Bidding on behalf of any team */}
                                        <div className="pt-3 border-t border-purple-900/60 space-y-2">
                                            <div className="text-xs font-mono uppercase tracking-wider text-purple-400 font-bold">
                                                Proxy Bid On Behalf of Team:
                                            </div>
                                            <div className="flex space-x-2">
                                                <select
                                                    value={selectedAdminTeam}
                                                    onChange={(e) => setSelectedAdminTeam(e.target.value)}
                                                    className="flex-1 bg-[#160733] border border-purple-800/80 rounded-xl text-xs font-mono text-white p-2.5 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                                                >
                                                    {teams.map((t) => (
                                                        <option key={t.id} value={t.id} className="bg-[#0f0622]">
                                                            {t.name} (Rem: {t.remaining_budget} TK)
                                                        </option>
                                                    ))}
                                                </select>
                                                <button
                                                    onClick={() => handlePlaceBid(selectedAdminTeam)}
                                                    disabled={isBidding}
                                                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-mono font-bold text-xs rounded-xl uppercase shadow-md transition-all"
                                                >
                                                    Bid
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    /* Bring Next Player to Stage */
                                    <div className="space-y-3">
                                        <div className="text-xs font-mono uppercase tracking-wider text-purple-400 font-bold">
                                            Bring Player to Stage:
                                        </div>
                                        <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                                            {upcomingPlayers.map((p) => (
                                                <div 
                                                    key={p.id}
                                                    className="p-2.5 rounded-xl bg-[#160733] border border-purple-900/50 flex items-center justify-between text-xs font-mono hover:border-purple-600 transition-colors"
                                                >
                                                    <div>
                                                        <div className="font-bold text-white flex items-center space-x-2">
                                                            <span className="px-1.5 py-0.5 rounded bg-purple-950 text-[10px] text-fuchsia-300 font-bold border border-purple-800">
                                                                Cat {p.category?.code}
                                                            </span>
                                                            <span>{p.name}</span>
                                                        </div>
                                                        <div className="text-[10px] text-purple-300/60 mt-0.5">
                                                            {p.role} • Base {p.category?.base_price} TK
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleBringToStage(p.id)}
                                                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold uppercase text-[11px] tracking-wider transition-all shadow-sm"
                                                    >
                                                        Stage
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Auction Reset Button */}
                                <div className="pt-4 border-t border-purple-900/60">
                                    <button
                                        onClick={() => setResetModalOpen(true)}
                                        className="w-full py-2.5 px-4 rounded-xl bg-[#160733] hover:bg-rose-950/80 border border-purple-900 hover:border-rose-700/60 text-xs font-mono text-purple-300 hover:text-rose-300 uppercase tracking-wider transition-all flex items-center justify-center space-x-2"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset Entire Auction</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* SPECTATOR / GUEST WELCOME CARD */}
                        {!currentUser && (
                            <div className="bg-[#0f0622] rounded-2xl border border-purple-500/30 p-6 shadow-2xl text-center space-y-4">
                                <Shield className="w-10 h-10 text-purple-400 mx-auto" />
                                <h3 className="text-lg font-bold font-mono text-white">
                                    Live Spectator Mode
                                </h3>
                                <p className="text-xs text-purple-300/70 font-mono">
                                    You are viewing the purple broadcast arena. Switch identity to test manager bidding or auctioneer controls.
                                </p>
                                <div className="pt-2">
                                    <span className="text-[10px] font-mono uppercase tracking-widest text-purple-400 block mb-2 font-bold">
                                        Quick 1-Click Test Login:
                                    </span>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={() => router.post(route('user.switch', 1))}
                                            className="px-3 py-2 rounded-xl bg-[#160733] hover:bg-purple-900 border border-purple-800 text-xs font-mono text-purple-200 transition-colors"
                                        >
                                            Auctioneer
                                        </button>
                                        <button
                                            onClick={() => router.post(route('user.switch', 2))}
                                            className="px-3 py-2 rounded-xl bg-[#160733] hover:bg-purple-900 border border-purple-800 text-xs font-mono text-purple-200 transition-colors"
                                        >
                                            Dhaka Manager
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* LIVE LEAGUE TABLE / ALL 6 TEAMS SUMMARY */}
                        <div className="bg-[#0f0622] rounded-2xl border border-purple-500/25 p-5 shadow-xl space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
                                <div className="flex items-center space-x-2">
                                    <Users className="w-4 h-4 text-fuchsia-400" />
                                    <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                        League Standings & Budgets
                                    </h3>
                                </div>
                                <span className="text-[10px] font-mono text-purple-400/80 font-bold">
                                    6 Teams
                                </span>
                            </div>

                            <div className="space-y-3">
                                {teams.map((t) => {
                                    const isLeading = currentPlayer?.current_highest_bidder?.id === t.id;
                                    return (
                                        <div 
                                            key={t.id}
                                            className={`p-3 rounded-xl border transition-all ${
                                                isLeading 
                                                    ? 'bg-gradient-to-r from-purple-950/90 to-[#220b48] border-purple-400 ring-1 ring-purple-400/50 shadow-[0_0_15px_rgba(168,85,247,0.25)]' 
                                                    : 'bg-[#14072c]/70 border-purple-900/40 hover:border-purple-600/40'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center space-x-2.5">
                                                    {t.logo ? (
                                                        <img 
                                                            src={t.logo} 
                                                            alt={t.name} 
                                                            className="w-7 h-7 rounded-lg object-contain bg-purple-950 border border-purple-800 p-0.5 flex-shrink-0"
                                                        />
                                                    ) : (
                                                        <span 
                                                            className="w-2.5 h-8 rounded-full flex-shrink-0"
                                                            style={{ backgroundColor: t.color }}
                                                        />
                                                    )}
                                                    <div>
                                                        <div className="font-bold text-white text-xs font-mono">
                                                            {t.name}
                                                        </div>
                                                        <div className="text-[10px] text-purple-300/60 font-mono">
                                                            Squad: {t.squad_count}/9 Players
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right font-mono">
                                                    <div className="text-xs font-bold text-fuchsia-300">
                                                        {t.remaining_budget} TK
                                                    </div>
                                                    <div className="text-[10px] text-purple-400/70">
                                                        Spent: {t.spent_budget} TK
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Category Mini Badges */}
                                            <div className="flex items-center space-x-1 mt-2 pt-2 border-t border-purple-900/50">
                                                {categories.map((c) => {
                                                    const hasCat = t.drafted_category_codes?.includes(c.code);
                                                    return (
                                                        <span
                                                            key={c.id}
                                                            className={`flex-1 text-center py-0.5 rounded text-[8px] font-mono font-bold ${
                                                                hasCat 
                                                                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-600/40' 
                                                                    : 'bg-[#0f0622] text-purple-700 border border-purple-950'
                                                            }`}
                                                        >
                                                            {c.code}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                    </div>
                </div>
            </main>

            {/* Reset Auction Confirmation Modal */}
            {resetModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-[#0f0622] border border-purple-500/40 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="w-12 h-12 rounded-full bg-rose-950/80 border border-rose-600/50 flex items-center justify-center text-rose-400">
                            <AlertCircle className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold font-mono text-white">
                            Reset Entire Auction?
                        </h3>
                        <p className="text-xs font-mono text-purple-300/80 leading-relaxed">
                            This will wipe all placed bids, reset team spent budgets back to 5,000 TK, release all drafted players back to UPCOMING, and reset the stage. This action is irreversible.
                        </p>
                        <div className="flex justify-end space-x-3 pt-4 border-t border-purple-900/60">
                            <button
                                onClick={() => setResetModalOpen(false)}
                                className="px-4 py-2 rounded-xl bg-[#160733] hover:bg-purple-900 text-purple-300 font-mono text-xs transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleResetAuction}
                                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition-colors shadow-lg shadow-rose-950"
                            >
                                Confirm Reset
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

