import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import Navbar from '@/Components/Navbar';
import BroadcastPlayerCard from '@/Components/BroadcastPlayerCard';
import { sound } from '@/Components/SoundEffects';
import confetti from 'canvas-confetti';
import {
    Gavel,
    TrendingUp,
    Clock,
    Shield,
    Users,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Award,
    Flame,
    RotateCcw,
    ChevronRight,
    Zap,
    Lock,
    Sparkles,
    Radio,
    Play,
    Pause,
    PlusCircle,
    Volume2,
    VolumeX,
    Keyboard
} from 'lucide-react';

export default function AuctionIndex({
    auction = {},
    currentUser: propUser,
    categories: propCategories,
    upcomingPlayers: propUpcomingPlayers,
    teams: propTeams,
}) {
    const { auth } = usePage().props;
    const currentUser = propUser ?? auth?.user ?? auction?.auth_user ?? null;
    const [categories, setCategories] = useState(propCategories ?? auction?.categories ?? []);
    const [upcomingPlayers, setUpcomingPlayers] = useState(propUpcomingPlayers ?? auction?.upcoming_players ?? []);

    // Reactive State
    const [currentPlayer, setCurrentPlayer] = useState(auction?.current_player ?? null);
    const [currentCategory, setCurrentCategory] = useState(auction?.current_category ?? null);
    const [state, setState] = useState(auction?.state ?? { status: 'IDLE', timer_seconds: 20, is_timer_running: false });
    const [recentBids, setRecentBids] = useState(auction?.recent_bids ?? []);
    const [teams, setTeams] = useState(propTeams ?? auction?.teams ?? auction?.teams_summary ?? []);
    const [stats, setStats] = useState(auction?.stats ?? {});
    const [timerSeconds, setTimerSeconds] = useState(auction?.state?.timer_seconds ?? 20);
    const [isTimerRunning, setIsTimerRunning] = useState(auction?.state?.is_timer_running ?? false);
    const [isBidding, setIsBidding] = useState(false);
    const [selectedAdminTeam, setSelectedAdminTeam] = useState(teams[0]?.id || '');
    const [notification, setNotification] = useState(null);
    const [resetModalOpen, setResetModalOpen] = useState(false);

    // Keep upcomingPlayers in sync if props change
    useEffect(() => {
        if (propUpcomingPlayers) {
            setUpcomingPlayers(propUpcomingPlayers);
        } else if (auction?.upcoming_players) {
            setUpcomingPlayers(auction.upcoming_players);
        }
    }, [propUpcomingPlayers, auction?.upcoming_players]);

    // Keep local states in sync if props change
    useEffect(() => {
        if (auction) {
            if (auction.current_player !== undefined) setCurrentPlayer(auction.current_player);
            if (auction.current_category !== undefined) setCurrentCategory(auction.current_category);
            if (auction.state) setState(auction.state);
            if (auction.recent_bids) setRecentBids(auction.recent_bids);
            if (auction.teams) setTeams(auction.teams);
            if (auction.stats) setStats(auction.stats);
            if (auction.upcoming_players) setUpcomingPlayers(auction.upcoming_players);
            if (auction.categories) setCategories(auction.categories);
        }
    }, [auction]);

    // Ensure selectedAdminTeam is set when teams load
    useEffect(() => {
        if (!selectedAdminTeam && teams.length > 0) {
            setSelectedAdminTeam(teams[0].id);
        }
    }, [teams, selectedAdminTeam]);

    // Timer interval ref
    const timerRef = useRef(null);

    // Show temporary notification toast
    const showNotification = (msg, type = 'info') => {
        setNotification({ msg, type });
        setTimeout(() => setNotification(null), 4000);
    };

    // Tracking ref for real-time delta detection
    const prevSyncRef = useRef({
        lastBidId: auction?.recent_bids?.[0]?.id ?? null,
        currentPlayerId: (auction?.current_player || auction?.currentPlayer)?.id ?? null,
        soldCount: auction?.stats?.sold_players ?? 0,
        unsoldCount: auction?.stats?.unsold_players ?? 0,
    });

    // Unified State Synchronizer (Called by Poller and Echo)
    const syncAuctionState = (data) => {
        if (!data || !data.state) return;
        const prev = prevSyncRef.current;

        const latestBid = data.recent_bids?.[0];
        const prevBidId = prev.lastBidId;

        // 1. Detect new Bid
        if (latestBid && prevBidId !== undefined && latestBid.id !== prevBidId) {
            sound.playBid();
            setTimerSeconds(20);
            setIsTimerRunning(true);
        }

        // 2. Detect Sold
        if (prev.soldCount !== undefined && data.stats?.sold_players > prev.soldCount) {
            sound.playSold();
            try {
                confetti({
                    particleCount: 120,
                    spread: 80,
                    origin: { y: 0.6 },
                    colors: ['#a855f7', '#ec4899', '#10b981', '#fbbf24', '#ffffff']
                });
            } catch (err) { }
            const soldPlayer = data.last_sold_player;
            if (soldPlayer) {
                showNotification(`SOLD! ${soldPlayer.name} sold to ${soldPlayer.team_name || 'franchise'} for ${soldPlayer.sold_price} TK!`, 'success');
            }
        }

        // 3. Detect Unsold
        if (prev.unsoldCount !== undefined && data.stats?.unsold_players > prev.unsoldCount) {
            sound.playUnsold();
            const unsoldPlayer = data.last_unsold_player;
            if (unsoldPlayer) {
                showNotification(`${unsoldPlayer.name} went UNSOLD.`, 'warning');
            }
        }

        // 4. Detect stage change
        if (data.current_player && data.current_player.id !== prev.currentPlayerId && prev.currentPlayerId !== null) {
            showNotification(`${data.current_player.name} is on stage!`, 'success');
        }

        // Update React states seamlessly without page reload
        setCurrentPlayer(data.current_player);
        setCurrentCategory(data.current_category);
        setState(data.state);
        if (data.teams) setTeams(data.teams);
        if (data.recent_bids) setRecentBids(data.recent_bids);
        if (data.upcoming_players) setUpcomingPlayers(data.upcoming_players);
        if (data.categories) setCategories(data.categories);

        // Timer sync
        if (data.state.is_timer_running !== isTimerRunning) {
            setIsTimerRunning(data.state.is_timer_running);
            setTimerSeconds(data.state.timer_seconds ?? 20);
        } else if (Math.abs((data.state.timer_seconds ?? 20) - timerSeconds) > 3) {
            setTimerSeconds(data.state.timer_seconds ?? 20);
        }

        prevSyncRef.current = {
            lastBidId: latestBid?.id ?? null,
            currentPlayerId: data.current_player?.id ?? null,
            soldCount: data.stats?.sold_players ?? 0,
            unsoldCount: data.stats?.unsold_players ?? 0,
        };
    };

    // Fast Trigger to update immediately without waiting for next poll
    const fetchAuctionStateNow = async () => {
        try {
            const res = await fetch(route('auction.state'), {
                headers: { 'Accept': 'application/json' },
                cache: 'no-store'
            });
            if (res.ok) {
                const data = await res.json();
                syncAuctionState(data);
            }
        } catch (e) { }
    };

    // Live Auto-Sync Poller (Every 1000ms - 100% Real-Time Live Without Page Reload)
    useEffect(() => {
        let active = true;

        const poll = async () => {
            try {
                const res = await fetch(route('auction.state'), {
                    headers: { 'Accept': 'application/json' },
                    cache: 'no-store'
                });
                if (active && res.ok) {
                    const data = await res.json();
                    syncAuctionState(data);
                }
            } catch (err) { }
        };

        const interval = setInterval(poll, 1000);
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, [isTimerRunning, timerSeconds]);

    // Real-Time WebSockets Listener using Laravel Echo (Active alongside poller)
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

            if (e.teamsSummary) setTeams(e.teamsSummary);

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
            fetchAuctionStateNow();
        });

        // 3. Player Sold
        channel.listen('.player.sold', (e) => {
            sound.playSold();
            try {
                confetti({
                    particleCount: 120,
                    spread: 80,
                    origin: { y: 0.6 },
                    colors: ['#a855f7', '#ec4899', '#10b981', '#fbbf24', '#ffffff']
                });
            } catch (err) { }

            setCurrentPlayer(null);
            setIsTimerRunning(false);
            if (e.teamsSummary) setTeams(e.teamsSummary);
            showNotification(`SOLD! ${e.playerName} sold to ${e.teamName} for ${e.soldPrice} TK!`, 'success');
            fetchAuctionStateNow();
        });

        // 4. Player Unsold
        channel.listen('.player.unsold', (e) => {
            sound.playUnsold();
            setCurrentPlayer(null);
            setIsTimerRunning(false);
            if (e.teamsSummary) setTeams(e.teamsSummary);
            showNotification(`${e.playerName} went UNSOLD.`, 'warning');
            fetchAuctionStateNow();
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
            fetchAuctionStateNow();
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
        ? (teams.find((t) => t.id === (currentUser.team_id || currentUser.team?.id)) || auction?.my_team || null)
        : null;

    // Calculate dynamic guard for myTeam on current player
    const myGuard = myTeam?.guard;
    const nextBidAmount = currentPlayer?.next_bid_amount || currentCategory?.opening_bid || 550;
    const isHighestBidder = currentPlayer?.current_highest_bidder?.id === myTeam?.id;
    const canBid = myTeam && myGuard?.eligible && !isHighestBidder && nextBidAmount <= (myGuard?.max_bid || 0);

    // Place Bid Handler (Live Instant AJAX without full Inertia reload)
    const handlePlaceBid = async (teamId = null) => {
        if (!currentPlayer || isBidding) return;

        const targetTeamId = teamId || (currentUser?.is_admin ? selectedAdminTeam : myTeam?.id);
        setIsBidding(true);

        try {
            const res = await axios.post(
                route('auction.bid'),
                {
                    player_id: currentPlayer.id,
                    team_id: targetTeamId,
                },
                {
                    headers: { 'Accept': 'application/json' },
                }
            );

            if (res.data?.success) {
                sound.playBid();
                if (res.data.player) {
                    setCurrentPlayer((prev) => ({
                        ...prev,
                        ...res.data.player,
                    }));
                }
                setTimerSeconds(20);
                setIsTimerRunning(true);
            }
            await fetchAuctionStateNow();
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.response?.data?.errors?.bid || 'Failed to place bid';
            showNotification(errorMsg, 'error');
        } finally {
            setIsBidding(false);
        }
    };

    // Keyboard Shortcut (Spacebar or B) for instant live bidding
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) {
                return;
            }
            if ((e.code === 'Space' || e.key === 'b' || e.key === 'B') && canBid && !isBidding) {
                e.preventDefault();
                handlePlaceBid();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [canBid, isBidding, currentPlayer]);

    // Admin: Bring Player to Stage
    const handleBringToStage = async (playerId) => {
        try {
            const res = await axios.post(
                route('auction.stage'),
                { player_id: playerId },
                { headers: { 'Accept': 'application/json' } }
            );
            if (res.data?.success && res.data.player) {
                setCurrentPlayer(res.data.player);
                showNotification(`${res.data.player.name} is on stage!`, 'success');
            }
            await fetchAuctionStateNow();
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.response?.data?.errors?.stage || 'Action failed';
            showNotification(errorMsg, 'error');
        }
    };

    // Admin: Hammer Down / Sell
    const handleSell = async () => {
        if (!currentPlayer || !currentPlayer.current_highest_bidder) return;
        try {
            const res = await axios.post(
                route('auction.sell'),
                { player_id: currentPlayer.id },
                { headers: { 'Accept': 'application/json' } }
            );
            sound.playSold();
            try {
                confetti({
                    particleCount: 120,
                    spread: 80,
                    origin: { y: 0.6 },
                    colors: ['#a855f7', '#ec4899', '#10b981', '#fbbf24', '#ffffff']
                });
            } catch (e) { }
            showNotification(res.data?.message || 'Player sold successfully!', 'success');
            await fetchAuctionStateNow();
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.response?.data?.errors?.sell || 'Action failed';
            showNotification(errorMsg, 'error');
        }
    };

    // Admin: Mark Unsold
    const handleUnsold = async () => {
        if (!currentPlayer) return;
        try {
            const res = await axios.post(
                route('auction.unsold'),
                { player_id: currentPlayer.id },
                { headers: { 'Accept': 'application/json' } }
            );
            sound.playUnsold();
            showNotification(res.data?.message || 'Player marked as unsold.', 'warning');
            await fetchAuctionStateNow();
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.response?.data?.errors?.unsold || 'Action failed';
            showNotification(errorMsg, 'error');
        }
    };

    // Admin: Reset Countdown Timer (+15s / 20s)
    const handleExtendTimer = async (seconds = 20) => {
        try {
            setTimerSeconds(seconds);
            setIsTimerRunning(true);
            await axios.post(
                route('auction.timer'),
                { seconds: seconds, is_running: true },
                { headers: { 'Accept': 'application/json' } }
            );
            await fetchAuctionStateNow();
        } catch (e) { }
    };

    // Admin: Toggle Timer Pause/Resume
    const handleToggleTimer = async () => {
        try {
            const nextRunning = !isTimerRunning;
            setIsTimerRunning(nextRunning);
            await axios.post(
                route('auction.timer'),
                { seconds: timerSeconds, is_running: nextRunning },
                { headers: { 'Accept': 'application/json' } }
            );
            await fetchAuctionStateNow();
        } catch (e) { }
    };

    // Admin: Reset Auction
    const handleResetAuction = async () => {
        setResetModalOpen(false);
        try {
            await axios.post(
                route('auction.reset'),
                {},
                { headers: { 'Accept': 'application/json' } }
            );
            showNotification('Auction reset to initial state!', 'info');
            await fetchAuctionStateNow();
        } catch (err) {
            showNotification('Failed to reset auction', 'error');
        }
    };

    return (
        <div className="min-h-screen bg-[#030717] text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white relative">
            {/* Subtle background navy ambient glow */}
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(14,165,233,0.12),transparent)] pointer-events-none z-0" />

            <Head title="Live Cricket Auction Arena - Ambagan Premier League" />

            {/* Top Navigation */}
            <Navbar />

            {/* Floating Notification */}
            {notification && (
                <div className="fixed top-20 right-6 z-50 animate-bounce">
                    <div className={`px-4 py-3 rounded-xl shadow-2xl border text-sm font-medium flex items-center space-x-2.5 backdrop-blur-md ${notification.type === 'success'
                        ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
                        : notification.type === 'error'
                            ? 'bg-rose-950/90 border-rose-500/50 text-rose-200'
                            : 'bg-[#071330]/90 border-sky-500/40 text-sky-200'
                        }`}>
                        <Sparkles className="w-4 h-4 text-current" />
                        <span>{notification.msg}</span>
                    </div>
                </div>
            )}

            {/* LIVE STAGE STATUS BAR (Top Broadcast Strip) */}
            <div className="bg-[#050e24]/95 border-b border-blue-900/60 px-4 py-2.5 relative z-10 shadow-md">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono">
                    <div className="flex items-center space-x-3">
                        <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[#08183a]/80 border border-cyan-500/40 text-cyan-300">
                            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping inline-block" />
                            <span className="font-extrabold uppercase tracking-wider">LIVE DRAFT ARENA</span>
                        </div>
                        <span className="text-sky-300/70 hidden sm:inline">•</span>
                        <div className="text-sky-200 flex items-center space-x-1.5 font-bold">
                            <span>CATEGORY {currentCategory?.code || '—'}:</span>
                            <span className="text-white font-extrabold">{currentCategory?.name || 'Awaiting Stage'}</span>
                            <span className="text-cyan-400">({currentCategory?.base_price} TK Base)</span>
                        </div>
                    </div>

                    <div className="flex items-center space-x-4">
                        {/* Spacebar Shortcut Hint for managers */}
                        {currentUser?.is_manager && canBid && (
                            <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-[#071330] border border-blue-800/60 text-sky-300">
                                <Keyboard className="w-3.5 h-3.5 text-cyan-400" />
                                <span>Press <kbd className="px-1.5 py-0.5 rounded bg-blue-950 border border-blue-600 font-bold text-white text-[10px]">SPACE</kbd> to Bid</span>
                            </div>
                        )}

                        {/* Audience Screen Shortcut */}
                        <Link
                            href="/audience"
                            target="_blank"
                            className="px-3 py-1 rounded-lg bg-[#071330] hover:bg-blue-900/80 border border-blue-800 text-sky-300 hover:text-white transition-all flex items-center space-x-1.5"
                        >
                            <span>Audience Screen</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Categories Progression Ribbon */}
            <div className="bg-[#050e24]/80 border-b border-blue-900/40 px-4 py-2 overflow-x-auto scrollbar-none relative z-10">
                <div className="max-w-7xl mx-auto flex items-center justify-between min-w-[760px] space-x-2">
                    {categories.map((cat) => {
                        const isActive = currentCategory?.id === cat.id;
                        const isDone = (cat.sold_count || 0) >= 6;
                        return (
                            <div
                                key={cat.id}
                                className={`flex-1 px-3 py-1.5 rounded-xl border transition-all text-center ${isActive
                                    ? 'bg-gradient-to-br from-blue-900/80 to-indigo-950/90 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)] ring-1 ring-cyan-400'
                                    : isDone
                                        ? 'bg-[#061026]/50 border-blue-950 text-sky-400/40'
                                        : 'bg-[#071433]/70 border-blue-900/40 text-sky-200/70 hover:border-sky-500/60'
                                    }`}
                            >
                                <div className="flex items-center justify-center space-x-1.5">
                                    <span className="font-mono font-bold text-xs text-white">
                                        CAT {cat.code}
                                    </span>
                                    {isDone && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                                </div>
                                <div className="text-[11px] font-mono tracking-tight text-sky-300 mt-0.5">
                                    {cat.base_price} TK
                                </div>
                                <div className="text-[9px] font-mono text-sky-400/60 uppercase mt-0.5">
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

                    {/* ======================================================== */}
                    {/* LEFT COLUMN: ACTIVE STAGE HERO & WATERFALL LOG (8 cols) */}
                    {/* ======================================================== */}
                    <div className="lg:col-span-8 space-y-6">
                        {currentPlayer ? (
                            <div className="space-y-4">
                                {/* Professional IPL Broadcast Player Card */}
                                <BroadcastPlayerCard
                                    player={currentPlayer}
                                    timerSeconds={timerSeconds}
                                    variant="standard"
                                />

                                {/* Live Stage Countdown Strip */}
                                <div className="bg-[#061129] rounded-2xl border border-blue-900/50 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono shadow-[0_4px_25px_rgba(6,17,41,0.8)]">
                                    <div className="flex items-center space-x-3 w-full sm:w-auto">
                                        <Clock className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                                        <div className="flex-1">
                                            <div className="text-[10px] uppercase tracking-widest text-sky-400 font-bold">STAGE CLOCK</div>
                                            <div className="text-xs text-sky-300/70">Resets to 20s on every valid bid</div>
                                        </div>
                                    </div>

                                    {/* Progress countdown bar */}
                                    <div className="flex-1 w-full max-w-xs bg-blue-950/80 h-3 rounded-full overflow-hidden border border-blue-900/50">
                                        <div
                                            className={`h-full transition-all duration-1000 ${timerSeconds <= 5
                                                ? 'bg-rose-500 shadow-[0_0_12px_#f43f5e]'
                                                : timerSeconds <= 10
                                                    ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]'
                                                    : 'bg-gradient-to-r from-blue-500 via-sky-400 to-cyan-400 shadow-[0_0_12px_#38bdf8]'
                                                }`}
                                            style={{ width: `${(timerSeconds / 20) * 100}%` }}
                                        />
                                    </div>

                                    <div className="flex items-center space-x-4 w-full sm:w-auto justify-between sm:justify-end">
                                        <div className={`text-3xl font-black ${timerSeconds <= 5 ? 'text-rose-500 animate-pulse' : timerSeconds <= 10 ? 'text-amber-400' : 'text-white'
                                            }`}>
                                            {timerSeconds}s
                                        </div>
                                        <div className="text-right pl-4 border-l border-blue-900/60">
                                            <span className="text-[10px] uppercase text-sky-400 block font-bold">NEXT MIN BID</span>
                                            <span className="text-lg font-black text-cyan-300">
                                                {currentPlayer.next_bid_amount} TK
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Empty Stage / Standby Screen */
                            <div className="bg-[#061129] rounded-2xl border border-blue-900/50 p-12 text-center shadow-2xl relative overflow-hidden">
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1),transparent_70%)] pointer-events-none" />
                                <div className="w-16 h-16 rounded-2xl bg-[#08183a] border border-blue-700/60 flex items-center justify-center mx-auto mb-4 text-sky-300 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
                                    <Gavel className="w-8 h-8" />
                                </div>
                                <h2 className="text-2xl font-bold font-mono text-white tracking-tight">
                                    AUCTION BLOCK EMPTY
                                </h2>
                                <p className="text-sky-300/70 text-sm max-w-md mx-auto mt-2 font-mono">
                                    Waiting for Chief Auctioneer to bring the next player to the stage.
                                </p>

                                {currentUser?.is_admin && upcomingPlayers.length > 0 && (
                                    <div className="mt-8 pt-6 border-t border-blue-900/60 relative z-10">
                                        <div className="text-xs font-mono uppercase tracking-widest text-sky-400 mb-3 font-bold">
                                            Fast-Track: Nominate Next Player to Stage
                                        </div>
                                        <div className="flex flex-wrap justify-center gap-3">
                                            {upcomingPlayers.slice(0, 4).map((p) => (
                                                <button
                                                    key={p.id}
                                                    onClick={() => handleBringToStage(p.id)}
                                                    className="px-4 py-2 rounded-xl bg-[#08183a] hover:bg-blue-900/80 border border-blue-800 hover:border-cyan-400 text-xs font-mono text-sky-200 hover:text-white transition-all flex items-center space-x-2 shadow-sm"
                                                >
                                                    <span className="px-1.5 py-0.5 rounded bg-blue-950 text-[10px] text-cyan-300 font-bold border border-blue-800">
                                                        {p.category?.code}
                                                    </span>
                                                    <span>{p.name}</span>
                                                    <ChevronRight className="w-3.5 h-3.5 text-sky-400" />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Recent Bids Waterfall Stream Ticker */}
                        <div className="bg-[#061129] rounded-2xl border border-blue-900/50 p-5 shadow-xl">
                            <div className="flex items-center justify-between pb-3 border-b border-blue-900/60">
                                <div className="flex items-center space-x-2">
                                    <TrendingUp className="w-4 h-4 text-cyan-400" />
                                    <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                        Live Bid Stream Waterfall
                                    </h3>
                                </div>
                                <span className="text-[10px] font-mono text-sky-400/80 font-bold">
                                    {recentBids.length} bids recorded on current player
                                </span>
                            </div>

                            <div className="mt-4 space-y-2 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
                                {recentBids.length > 0 ? (
                                    recentBids.map((b, idx) => (
                                        <div
                                            key={b.id}
                                            className={`flex items-center justify-between p-3 rounded-xl border text-xs font-mono transition-all ${idx === 0
                                                ? 'bg-gradient-to-r from-blue-950/90 to-[#0c2452] border-cyan-400 ring-1 ring-cyan-400/40 shadow-md'
                                                : 'bg-[#040e24]/70 border-blue-900/40'
                                                }`}
                                        >
                                            <div className="flex items-center space-x-3">
                                                {idx === 0 ? (
                                                    <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400 text-amber-300 text-[10px] flex items-center justify-center font-bold">
                                                        👑
                                                    </span>
                                                ) : (
                                                    <span className="text-sky-400 font-mono text-[11px] font-bold w-5 text-center">
                                                        #{b.bid_count}
                                                    </span>
                                                )}

                                                {b.team_logo ? (
                                                    <img
                                                        src={b.team_logo}
                                                        alt={b.team_short_code}
                                                        className="w-5 h-5 rounded object-contain bg-blue-950 flex-shrink-0"
                                                    />
                                                ) : (
                                                    <span
                                                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                                        style={{ backgroundColor: b.team_color }}
                                                    />
                                                )}

                                                <span className="font-bold text-white">
                                                    {b.team_name}
                                                </span>
                                            </div>

                                            <div className="flex items-center space-x-4">
                                                <span className="font-black text-cyan-300 text-sm">
                                                    {b.amount} TK
                                                </span>
                                                <span className="text-[10px] text-sky-400/70">
                                                    {new Date(b.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-8 text-sky-400/60 text-xs font-mono">
                                        No bids in the stream for this player round.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ======================================================== */}
                    {/* RIGHT COLUMN: BIDDING DESK & LEAGUE TABLE (4 cols) */}
                    {/* ======================================================== */}
                    <div className="lg:col-span-4 space-y-6">

                        {/* ==================================================== */}
                        {/* 1. MANAGER ELECTRONIC BIDDING PADDLE STATION */}
                        {/* ==================================================== */}
                        {currentUser?.is_manager ? (
                            <div className="bg-[#061129] rounded-2xl border-2 border-sky-500/40 p-6 shadow-2xl space-y-5 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

                                <div className="flex items-center justify-between pb-3 border-b border-blue-900/60 relative z-10">
                                    <div className="flex items-center space-x-3">
                                        {myTeam?.logo ? (
                                            <img
                                                src={myTeam.logo}
                                                alt={myTeam.name}
                                                className="w-10 h-10 rounded-xl object-contain bg-[#040e24] border border-sky-500/40 p-1 flex-shrink-0 shadow"
                                            />
                                        ) : (
                                            <div
                                                className="w-10 h-10 rounded-xl flex items-center justify-center font-mono font-black text-xs text-white shadow"
                                                style={{ backgroundColor: myTeam?.color || '#0284c7' }}
                                            >
                                                {myTeam?.short_code || 'TM'}
                                            </div>
                                        )}
                                        <div>
                                            <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-extrabold flex items-center space-x-1">
                                                <Zap className="w-3 h-3 text-cyan-400" />
                                                <span>BIDDING PADDLE ACTIVE</span>
                                            </div>
                                            <h3 className="font-black font-mono text-lg text-white truncate max-w-[180px]">
                                                {myTeam?.name}
                                            </h3>
                                        </div>
                                    </div>

                                    <div className="text-right">
                                        <span className="text-[10px] uppercase font-mono text-sky-400 block font-bold">SQUAD</span>
                                        <span className="text-xs font-mono font-black text-white px-2 py-0.5 rounded bg-blue-950 border border-blue-700/60">
                                            {myTeam?.squad_count || 0}/9
                                        </span>
                                    </div>
                                </div>

                                {/* Purse & Dynamic Guard Health Meter */}
                                <div className="grid grid-cols-2 gap-3 relative z-10">
                                    <div className="bg-[#08183a] p-3 rounded-xl border border-blue-900/50">
                                        <div className="text-[10px] uppercase font-mono text-sky-400/80 font-bold">Remaining Purse</div>
                                        <div className="text-xl font-black font-mono text-cyan-300 mt-0.5">
                                            {myTeam?.remaining_budget || 0} TK
                                        </div>
                                        <div className="text-[9px] font-mono text-sky-400/60 mt-0.5">Cap: 5,000 TK</div>
                                    </div>
                                    <div className="bg-[#08183a] p-3 rounded-xl border border-blue-900/50">
                                        <div className="text-[10px] uppercase font-mono text-sky-400/80 font-bold">Max Bid Allowed</div>
                                        <div className="text-xl font-black font-mono text-emerald-400 mt-0.5">
                                            {myGuard?.max_bid || 0} TK
                                        </div>
                                        <div className="text-[9px] font-mono text-amber-300/80 mt-0.5">
                                            -{myGuard?.required_reserve || 0} TK Reserved
                                        </div>
                                    </div>
                                </div>

                                {/* 9-Slot Category Blueprint Matrix */}
                                <div className="bg-[#08183a]/70 p-3.5 rounded-xl border border-blue-900/50 space-y-2 relative z-10">
                                    <div className="flex items-center justify-between text-xs font-mono">
                                        <span className="text-sky-300/80 uppercase tracking-wider text-[10px] font-bold">
                                            Category Roster Blueprint
                                        </span>
                                        <span className="text-[10px] font-mono text-sky-400">
                                            1 Player / Category
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-9 gap-1 pt-1">
                                        {categories.map((c) => {
                                            const hasCat = myTeam?.drafted_category_codes?.includes(c.code);
                                            const isCurrentCat = currentCategory?.id === c.id;
                                            return (
                                                <div
                                                    key={c.id}
                                                    title={`Category ${c.code}: ${hasCat ? 'Acquired ✅' : 'Open'}`}
                                                    className={`py-1.5 text-center rounded-lg text-[10px] font-mono font-black border transition-all ${hasCat
                                                        ? 'bg-emerald-950/90 border-emerald-500/70 text-emerald-300'
                                                        : isCurrentCat
                                                            ? 'bg-blue-900 border-cyan-400 text-white shadow-[0_0_10px_#38bdf8] animate-pulse'
                                                            : 'bg-[#030717] border-blue-950 text-slate-600'
                                                        }`}
                                                >
                                                    {c.code}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* THE PRO BIDDING PADDLE BUTTON */}
                                <div className="space-y-3 pt-2 relative z-10">
                                    {isHighestBidder ? (
                                        <div className="p-4 rounded-2xl bg-emerald-950/70 border-2 border-emerald-500/80 text-center shadow-[0_0_25px_rgba(16,185,129,0.3)] animate-pulse">
                                            <div className="flex items-center justify-center space-x-2 text-emerald-400 font-mono font-black text-sm uppercase tracking-wider">
                                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                                <span>YOU HOLD HIGHEST BID!</span>
                                            </div>
                                            <div className="text-2xl font-black font-mono text-white mt-1">
                                                ৳ {currentPlayer.current_bid} TK
                                            </div>
                                            <div className="text-[10px] font-mono text-emerald-300/80 mt-1">
                                                Waiting for auctioneer hammer or outbid call.
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => handlePlaceBid()}
                                            disabled={!canBid || isBidding}
                                            className={`w-full py-4 px-6 rounded-2xl font-mono font-black text-lg sm:text-xl uppercase tracking-wider transition-all transform flex flex-col items-center justify-center shadow-2xl relative overflow-hidden ${canBid && !isBidding
                                                ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:via-indigo-500 hover:to-cyan-400 text-white active:scale-[0.98] ring-4 ring-cyan-500/30 shadow-[0_0_35px_rgba(14,165,233,0.5)] cursor-pointer'
                                                : 'bg-blue-950/40 border border-blue-900/50 text-slate-500/50 cursor-not-allowed'
                                                }`}
                                        >
                                            <div className="flex items-center space-x-2">
                                                <Zap className="w-6 h-6 animate-pulse text-amber-300" />
                                                <span>
                                                    {isBidding
                                                        ? 'TRANSMITTING BID...'
                                                        : canBid
                                                            ? `RAISE PADDLE ➔ ${nextBidAmount} TK`
                                                            : 'PADDLE DISABLED'}
                                                </span>
                                            </div>
                                            {canBid && (
                                                <span className="text-[10px] font-normal text-sky-200 mt-0.5 tracking-normal">
                                                    (+50 TK Increment) • Click or Press [Spacebar]
                                                </span>
                                            )}
                                        </button>
                                    )}

                                    {/* Clear reason badge if disabled */}
                                    {currentPlayer && !canBid && !isHighestBidder && (
                                        <div className="p-3 rounded-xl bg-[#08183a] border border-blue-900/80 text-center text-xs font-mono text-sky-300">
                                            {myGuard?.already_has_category ? (
                                                <span className="text-amber-400 flex items-center justify-center space-x-1.5 font-bold">
                                                    <Lock className="w-4 h-4 text-amber-400" />
                                                    <span>Category {currentPlayer.category_code} already acquired</span>
                                                </span>
                                            ) : nextBidAmount > (myGuard?.max_bid || 0) ? (
                                                <span className="text-rose-400 flex items-center justify-center space-x-1.5 font-bold">
                                                    <AlertCircle className="w-4 h-4 text-rose-400" />
                                                    <span>Exceeds Max Allowed Bid ({myGuard?.max_bid} TK)</span>
                                                </span>
                                            ) : (
                                                <span>{myGuard?.reason || 'Bidding unavailable for this round'}</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : null}

                        {/* ==================================================== */}
                        {/* 2. CHIEF AUCTIONEER (ADMIN) COMMAND DESK */}
                        {/* ==================================================== */}
                        {currentUser?.is_admin && (
                            <div className="bg-[#061129] rounded-2xl border border-blue-900/60 p-6 shadow-2xl space-y-5">
                                <div className="flex items-center justify-between pb-3 border-b border-blue-900/60">
                                    <div className="flex items-center space-x-2">
                                        <Gavel className="w-4 h-4 text-cyan-400" />
                                        <h3 className="font-extrabold font-mono text-sm uppercase tracking-widest text-white">
                                            Chief Auctioneer Console
                                        </h3>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-mono text-[10px] font-bold shadow-sm">
                                        ADMIN GAVEL
                                    </span>
                                </div>

                                {/* Active Stage Actions */}
                                {currentPlayer ? (
                                    <div className="space-y-4">
                                        <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold">
                                            Stage Decision
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <button
                                                onClick={handleSell}
                                                disabled={!currentPlayer.current_highest_bidder}
                                                className={`py-3.5 px-4 rounded-xl font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-all ${currentPlayer.current_highest_bidder
                                                    ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white shadow-lg shadow-emerald-950 ring-2 ring-emerald-500/40 cursor-pointer'
                                                    : 'bg-blue-950/40 border border-blue-900/50 text-slate-500/50 cursor-not-allowed'
                                                    }`}
                                            >
                                                <Award className="w-4 h-4" />
                                                <span>HAMMER: SOLD</span>
                                            </button>

                                            <button
                                                onClick={handleUnsold}
                                                className="py-3.5 px-4 rounded-xl bg-[#08183a] hover:bg-rose-950/80 border border-blue-800 hover:border-rose-700 text-rose-300 font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-all shadow-sm"
                                            >
                                                <XCircle className="w-4 h-4" />
                                                <span>PASS: UNSOLD</span>
                                            </button>
                                        </div>

                                        {/* Timer Controls (+15s / Pause) */}
                                        <div className="pt-3 border-t border-blue-900/60 space-y-2">
                                            <div className="flex items-center justify-between text-xs font-mono">
                                                <span className="text-sky-400 uppercase tracking-wider font-bold">
                                                    Stage Clock Controls:
                                                </span>
                                                <span className="text-cyan-300 font-bold">
                                                    {timerSeconds}s remaining
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    onClick={() => handleExtendTimer(20)}
                                                    className="py-2 px-3 rounded-lg bg-[#08183a] hover:bg-blue-900/80 border border-blue-800 text-sky-200 text-xs font-mono font-bold uppercase transition-all flex items-center justify-center space-x-1.5"
                                                >
                                                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                                                    <span>+15s Reset</span>
                                                </button>
                                                <button
                                                    onClick={handleToggleTimer}
                                                    className="py-2 px-3 rounded-lg bg-[#08183a] hover:bg-blue-900/80 border border-blue-800 text-sky-200 text-xs font-mono font-bold uppercase transition-all flex items-center justify-center space-x-1.5"
                                                >
                                                    {isTimerRunning ? (
                                                        <>
                                                            <Pause className="w-3.5 h-3.5 text-amber-400" />
                                                            <span>Pause Clock</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Play className="w-3.5 h-3.5 text-emerald-400" />
                                                            <span>Resume Clock</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        {/* 1-Click Fast Proxy Bidding Grid for All 6 Teams */}
                                        <div className="pt-3 border-t border-blue-900/60 space-y-2">
                                            <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold">
                                                Instant Oral Proxy Bid (1-Click):
                                            </div>
                                            <div className="grid grid-cols-3 gap-2">
                                                {teams.map((t) => (
                                                    <button
                                                        key={t.id}
                                                        onClick={() => handlePlaceBid(t.id)}
                                                        disabled={isBidding}
                                                        className="p-2 rounded-xl bg-[#08183a] hover:bg-blue-900/80 border border-blue-800 hover:border-cyan-400 text-xs font-mono text-white transition-all flex items-center space-x-2 text-left"
                                                        title={`Bid ${nextBidAmount} TK on behalf of ${t.name}`}
                                                    >
                                                        {t.logo ? (
                                                            <img
                                                                src={t.logo}
                                                                alt={t.short_code}
                                                                className="w-5 h-5 rounded object-contain bg-blue-950 flex-shrink-0"
                                                            />
                                                        ) : (
                                                            <span
                                                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                                                style={{ backgroundColor: t.color }}
                                                            />
                                                        )}
                                                        <div className="truncate">
                                                            <div className="font-bold text-[11px] leading-none truncate">{t.short_code}</div>
                                                            <div className="text-[9px] text-cyan-300 font-bold mt-0.5">+{50}</div>
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    /* Bring Next Player to Stage */
                                    <div className="space-y-3">
                                        <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold">
                                            Bring Player to Stage:
                                        </div>
                                        <div className="max-h-60 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                                            {upcomingPlayers.map((p) => (
                                                <div
                                                    key={p.id}
                                                    className="p-2.5 rounded-xl bg-[#08183a] border border-blue-900/50 flex items-center justify-between text-xs font-mono hover:border-blue-600 transition-colors"
                                                >
                                                    <div>
                                                        <div className="font-bold text-white flex items-center space-x-2">
                                                            <span className="px-1.5 py-0.5 rounded bg-blue-950 text-[10px] text-cyan-300 font-bold border border-blue-800">
                                                                Cat {p.category?.code}
                                                            </span>
                                                            <span>{p.name}</span>
                                                        </div>
                                                        <div className="text-[10px] text-sky-300/60 mt-0.5">
                                                            {p.role} • Base {p.category?.base_price} TK
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleBringToStage(p.id)}
                                                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold uppercase text-[11px] tracking-wider transition-all shadow-sm"
                                                    >
                                                        Stage
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Auction Reset Button */}
                                <div className="pt-4 border-t border-blue-900/60">
                                    <button
                                        onClick={() => setResetModalOpen(true)}
                                        className="w-full py-2.5 px-4 rounded-xl bg-[#08183a] hover:bg-rose-950/80 border border-blue-900 hover:border-rose-700/60 text-xs font-mono text-sky-300 hover:text-rose-300 uppercase tracking-wider transition-all flex items-center justify-center space-x-2"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset Entire Auction</span>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* ==================================================== */}
                        {/* 3. SPECTATOR / GUEST QUICK TEST LOGIN CARD */}
                        {/* ==================================================== */}
                        {!currentUser && (
                            <div className="bg-[#061129] rounded-2xl border border-blue-900/60 p-6 shadow-2xl text-center space-y-4">
                                <Shield className="w-10 h-10 text-cyan-400 mx-auto" />
                                <h3 className="text-lg font-bold font-mono text-white">
                                    Live Spectator Mode
                                </h3>
                                <p className="text-xs text-sky-300/70 font-mono">
                                    You are viewing the live broadcast feed. Select an identity below to test live bidding or auctioneer controls:
                                </p>
                                <div className="pt-2">
                                    <span className="text-[10px] font-mono uppercase tracking-widest text-sky-400 block mb-2 font-bold">
                                        1-Click Demo Login:
                                    </span>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            onClick={() => router.post(route('user.switch', 1))}
                                            className="px-3 py-2 rounded-xl bg-[#08183a] hover:bg-blue-900 border border-blue-800 text-xs font-mono text-sky-200 transition-colors font-bold"
                                        >
                                            Chief Auctioneer
                                        </button>
                                        <button
                                            onClick={() => router.post(route('user.switch', 2))}
                                            className="px-3 py-2 rounded-xl bg-[#08183a] hover:bg-blue-900 border border-blue-800 text-xs font-mono text-sky-200 transition-colors font-bold"
                                        >
                                            Dhaka Manager
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ==================================================== */}
                        {/* 4. LIVE LEAGUE TABLE / ALL 6 TEAMS SUMMARY */}
                        {/* ==================================================== */}
                        <div className="bg-[#061129] rounded-2xl border border-blue-900/50 p-5 shadow-xl space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-blue-900/60">
                                <div className="flex items-center space-x-2">
                                    <Users className="w-4 h-4 text-cyan-400" />
                                    <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                        Franchise Standings & Purses
                                    </h3>
                                </div>
                                <span className="text-[10px] font-mono text-sky-400/80 font-bold">
                                    6 Teams
                                </span>
                            </div>

                            <div className="space-y-3">
                                {teams.map((t) => {
                                    const isLeading = currentPlayer?.current_highest_bidder?.id === t.id;
                                    return (
                                        <div
                                            key={t.id}
                                            className={`p-3 rounded-xl border transition-all ${isLeading
                                                ? 'bg-gradient-to-r from-blue-950/90 to-[#0c2452] border-cyan-400 ring-2 ring-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                                                : 'bg-[#040e24]/70 border-blue-900/40 hover:border-sky-600/40'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center space-x-2.5">
                                                    {t.logo ? (
                                                        <img
                                                            src={t.logo}
                                                            alt={t.name}
                                                            className="w-7 h-7 rounded-lg object-contain bg-blue-950 border border-blue-800 p-0.5 flex-shrink-0"
                                                        />
                                                    ) : (
                                                        <span
                                                            className="w-2.5 h-8 rounded-full flex-shrink-0"
                                                            style={{ backgroundColor: t.color }}
                                                        />
                                                    )}
                                                    <div>
                                                        <div className="font-bold text-white text-xs font-mono flex items-center space-x-1.5">
                                                            <span>{t.name}</span>
                                                            {isLeading && (
                                                                <span className="px-1.5 py-0.2 rounded bg-amber-400 text-black text-[9px] font-black uppercase">
                                                                    LEADING
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-sky-300/60 font-mono">
                                                            Drafted: {t.squad_count}/9 Players
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-right font-mono">
                                                    <div className="text-xs font-bold text-cyan-300">
                                                        {t.remaining_budget} TK
                                                    </div>
                                                    <div className="text-[10px] text-sky-400/70">
                                                        Spent: {t.spent_budget} TK
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Category Mini Badges */}
                                            <div className="flex items-center space-x-1 mt-2 pt-2 border-t border-blue-900/50">
                                                {categories.map((c) => {
                                                    const hasCat = t.drafted_category_codes?.includes(c.code);
                                                    return (
                                                        <span
                                                            key={c.id}
                                                            className={`flex-1 text-center py-0.5 rounded text-[8px] font-mono font-bold ${hasCat
                                                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-600/40'
                                                                : 'bg-[#030717] text-slate-600 border border-blue-950'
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

            {/* ======================================================== */}
            {/* STICKY FLOATING MOBILE / DESKTOP BIDDING DOCK */}
            {/* ======================================================== */}
            {currentPlayer && currentUser?.is_manager && (
                <div className="fixed bottom-0 inset-x-0 z-40 bg-[#040d21]/95 backdrop-blur-md border-t border-sky-500/40 p-3 sm:p-4 shadow-[0_-5px_25px_rgba(0,0,0,0.8)] lg:hidden">
                    <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
                        <div className="flex items-center space-x-2.5 min-w-0">
                            {currentPlayer.image_url ? (
                                <img
                                    src={currentPlayer.image_url}
                                    alt={currentPlayer.name}
                                    className="w-10 h-10 rounded-lg object-cover bg-blue-950 border border-sky-500 flex-shrink-0"
                                />
                            ) : (
                                <div className="w-10 h-10 rounded-lg bg-blue-950 border border-blue-700 flex items-center justify-center font-mono font-bold text-xs text-sky-300 flex-shrink-0">
                                    #{currentPlayer.jersey_number || '00'}
                                </div>
                            )}
                            <div className="truncate">
                                <div className="text-xs font-mono font-black text-white truncate">
                                    {currentPlayer.name}
                                </div>
                                <div className="text-[10px] font-mono text-cyan-300 font-bold">
                                    Bid: {currentPlayer.current_bid || currentPlayer.opening_bid} TK
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center space-x-2 flex-shrink-0">
                            <div className={`px-2 py-1 rounded-lg font-mono font-black text-xs ${timerSeconds <= 5 ? 'bg-rose-950 text-rose-300 border border-rose-500' : 'bg-blue-950 text-sky-200 border border-blue-700'
                                }`}>
                                ⏱ {timerSeconds}s
                            </div>

                            {isHighestBidder ? (
                                <div className="px-4 py-2 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-400 font-mono font-black text-xs">
                                    LEADING 👑
                                </div>
                            ) : (
                                <button
                                    onClick={() => handlePlaceBid()}
                                    disabled={!canBid || isBidding}
                                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-mono font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-950 disabled:opacity-50"
                                >
                                    BID {nextBidAmount} TK
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Reset Auction Confirmation Modal */}
            {resetModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-[#061129] border border-blue-900/60 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="w-12 h-12 rounded-full bg-rose-950/80 border border-rose-600/50 flex items-center justify-center text-rose-400">
                            <AlertCircle className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold font-mono text-white">
                            Reset Entire Auction?
                        </h3>
                        <p className="text-xs font-mono text-sky-300/80 leading-relaxed">
                            This will wipe all placed bids, reset team spent budgets back to 5,000 TK, release all drafted players back to UPCOMING, and reset the stage. This action is irreversible.
                        </p>
                        <div className="flex justify-end space-x-3 pt-4 border-t border-blue-900/60">
                            <button
                                onClick={() => setResetModalOpen(false)}
                                className="px-4 py-2 rounded-xl bg-[#08183a] hover:bg-blue-900 text-sky-300 font-mono text-xs transition-colors"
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
