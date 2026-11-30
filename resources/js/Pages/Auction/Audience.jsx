import React, { useState, useEffect, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import BroadcastPlayerCard from '@/Components/BroadcastPlayerCard';
import { sound } from '@/Components/SoundEffects';
import confetti from 'canvas-confetti';
import {
    Radio,
    Maximize2,
    Minimize2,
    Volume2,
    VolumeX,
    Clock,
    Flame,
    Award,
    TrendingUp,
    Users,
    CheckCircle2,
    XCircle,
    Layers,
    Sparkles,
    ArrowLeft
} from 'lucide-react';

export default function AudienceScreen({ auction = {}, categories: propCategories, teams: propTeams }) {
    // Synchronized auction state
    const [state, setState] = useState(auction?.state ?? { status: 'IDLE', timer_seconds: 20, is_timer_running: false });
    const [currentPlayer, setCurrentPlayer] = useState(auction?.current_player ?? null);
    const [currentCategory, setCurrentCategory] = useState(auction?.current_category ?? null);
    const [categories, setCategories] = useState(propCategories ?? auction?.categories ?? []);
    const [teams, setTeams] = useState(propTeams ?? auction?.teams ?? auction?.teams_summary ?? []);
    const [recentBids, setRecentBids] = useState(auction?.recent_bids ?? []);
    const [stats, setStats] = useState(auction?.stats ?? {});
    const [timerSeconds, setTimerSeconds] = useState(auction?.state?.timer_seconds ?? 20);
    const [isTimerRunning, setIsTimerRunning] = useState(auction?.state?.is_timer_running ?? false);

    // UI enhancements
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [soundOn, setSoundOn] = useState(true);
    const [soldCelebration, setSoldCelebration] = useState(null);
    const [unsoldAlert, setUnsoldAlert] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

    const timerRef = useRef(null);

    // Wall Clock Updater
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // Fullscreen toggle
    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => { });
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => { });
            }
        }
    };

    // Sound toggle
    const toggleSound = () => {
        const state = sound.toggleMute();
        setSoundOn(state);
    };

    // Fire big stadium confetti celebration
    const fireStadiumConfetti = () => {
        try {
            const count = 200;
            const defaults = { origin: { y: 0.7 } };

            function fire(particleRatio, opts) {
                confetti({
                    ...defaults,
                    ...opts,
                    particleCount: Math.floor(count * particleRatio)
                });
            }

            fire(0.25, { spread: 26, startVelocity: 55 });
            fire(0.2, { spread: 60 });
            fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
            fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
            fire(0.1, { spread: 120, startVelocity: 45 });
        } catch (e) { }
    };

    // Tracking ref for real-time delta detection on big screen
    const prevSyncRef = useRef({
        lastBidId: auction?.recent_bids?.[0]?.id ?? null,
        currentPlayerId: (auction?.current_player || auction?.currentPlayer)?.id ?? null,
        soldCount: auction?.stats?.sold_players ?? 0,
        unsoldCount: auction?.stats?.unsold_players ?? 0,
        initialLoaded: true,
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
            setSoldCelebration(null);
            setUnsoldAlert(null);
            setTimerSeconds(20);
            setIsTimerRunning(true);
        }

        // 2. Detect Sold
        if (prev.soldCount !== undefined && data.stats?.sold_players > prev.soldCount) {
            sound.playSold();
            fireStadiumConfetti();
            const soldPlayer = data.last_sold_player;
            if (soldPlayer) {
                setSoldCelebration({
                    playerName: soldPlayer.name,
                    teamName: soldPlayer.team_name,
                    teamShortCode: soldPlayer.team_short_code,
                    teamColor: soldPlayer.team_color,
                    teamLogo: soldPlayer.team_logo,
                    soldPrice: soldPlayer.sold_price,
                    categoryCode: soldPlayer.category_code,
                });
                setTimeout(() => setSoldCelebration(null), 8000);
            }
        }

        // 3. Detect Unsold
        if (prev.unsoldCount !== undefined && data.stats?.unsold_players > prev.unsoldCount) {
            sound.playUnsold();
            const unsoldPlayer = data.last_unsold_player;
            if (unsoldPlayer) {
                setUnsoldAlert({
                    playerName: unsoldPlayer.name,
                    categoryCode: unsoldPlayer.category_code,
                });
                setTimeout(() => setUnsoldAlert(null), 6000);
            }
        }

        // 4. Detect stage change
        if (data.current_player && data.current_player.id !== prev.currentPlayerId) {
            setSoldCelebration(null);
            setUnsoldAlert(null);
        }

        // Update states seamlessly without page reload
        setCurrentPlayer(data.current_player);
        setCurrentCategory(data.current_category);
        setState(data.state);
        if (data.teams) setTeams(data.teams);
        if (data.recent_bids) setRecentBids(data.recent_bids);
        if (data.stats) setStats(data.stats);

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
            initialLoaded: true,
        };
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

    // Real-Time WebSockets Listener (Laravel Echo)
    useEffect(() => {
        if (!window.Echo) return;

        const channel = window.Echo.channel('auction');

        // 1. Bid Placed
        channel.listen('.bid.placed', (e) => {
            sound.playBid();
            setSoldCelebration(null);
            setUnsoldAlert(null);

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
                ...prev.slice(0, 19),
            ]);

            setTimerSeconds(20);
            setIsTimerRunning(true);
        });

        // 2. Player Brought To Stage
        channel.listen('.player.stage_changed', (e) => {
            setSoldCelebration(null);
            setUnsoldAlert(null);
            setCurrentPlayer(e.player);
            setCurrentCategory(e.category);
            setState(e.auctionState);
            setTimerSeconds(e.auctionState.timer_seconds || 20);
            setIsTimerRunning(e.auctionState.is_timer_running);
            if (e.teamsSummary) setTeams(e.teamsSummary);
            setRecentBids([]);
        });

        // 3. Player Sold
        channel.listen('.player.sold', (e) => {
            sound.playSold();
            fireStadiumConfetti();

            setSoldCelebration({
                playerName: e.playerName,
                teamName: e.teamName,
                teamShortCode: e.teamShortCode,
                teamColor: e.teamColor,
                soldPrice: e.soldPrice,
                categoryCode: e.categoryCode,
            });

            setCurrentPlayer(null);
            setIsTimerRunning(false);
            if (e.teamsSummary) setTeams(e.teamsSummary);

            // Auto dismiss celebration after 7 seconds
            setTimeout(() => {
                setSoldCelebration(null);
            }, 7000);
        });

        // 4. Player Unsold
        channel.listen('.player.unsold', (e) => {
            sound.playUnsold();
            setUnsoldAlert({
                playerName: e.playerName,
                categoryCode: e.categoryCode,
            });

            setCurrentPlayer(null);
            setIsTimerRunning(false);
            if (e.teamsSummary) setTeams(e.teamsSummary);

            setTimeout(() => {
                setUnsoldAlert(null);
            }, 6000);
        });

        // 5. Timer Sync
        channel.listen('.timer.sync', (e) => {
            setTimerSeconds(e.secondsRemaining);
            setIsTimerRunning(e.isRunning);
        });

        // 6. Auction Reset
        channel.listen('.auction.reset', (e) => {
            setCurrentPlayer(null);
            setSoldCelebration(null);
            setUnsoldAlert(null);
            setRecentBids([]);
            if (e.teamsSummary) setTeams(e.teamsSummary);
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

    return (
        <div className="min-h-screen bg-[#030717] text-white flex flex-col font-sans selection:bg-blue-600 overflow-x-hidden select-none relative">
            {/* Subtle background navy ambient glow */}
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(14,165,233,0.12),transparent)] pointer-events-none z-0" />

            <Head title="Audience Big-Screen Live Broadcast - Ambagan Premier League" />

            {/* BROADCAST TOP CONTROL STRIP */}
            <header className="bg-[#050e24]/95 border-b border-blue-900/60 px-6 py-3 flex items-center justify-between z-40 relative">
                <div className="flex items-center space-x-6">
                    <div className="flex items-center space-x-3 flex-shrink-0 whitespace-nowrap">
                        <div className="h-9 px-2.5 rounded-lg bg-[#091533] border border-blue-700/60 text-sky-400 font-mono font-black text-base flex items-center justify-center tracking-tight shadow-sm flex-shrink-0">
                            APL
                        </div>
                        <div className="whitespace-nowrap">
                            <div className="font-mono font-extrabold text-xl tracking-tight text-white flex items-center space-x-2 whitespace-nowrap">
                                <span>AMBAGAN PREMIER LEAGUE</span>
                                <span className="text-sky-500">/</span>
                                <span className="text-xs font-bold uppercase tracking-widest text-cyan-400 bg-cyan-950/80 border border-cyan-500/40 px-2 py-0.5 rounded">
                                    STADIUM FEED
                                </span>
                            </div>
                            <div className="text-[11px] font-mono text-sky-300/70 flex items-center space-x-2 whitespace-nowrap">
                                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping flex-shrink-0"></span>
                                <span>&copy; BY ROKON MAHMUD • 6 TEAMS • 54 PLAYERS</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Clock & Controls */}
                <div className="flex items-center space-x-4">
                    <div className="hidden sm:flex flex-col text-right font-mono pr-4 border-r border-blue-900/60">
                        <span className="text-[10px] text-sky-400 uppercase tracking-widest font-bold">AUCTION TIME</span>
                        <span className="text-sm font-bold text-white">{currentTime}</span>
                    </div>

                    {/* Sound Toggle */}
                    <button
                        onClick={toggleSound}
                        className="p-2.5 rounded-lg bg-[#071330] hover:bg-blue-900/80 border border-blue-900/60 text-slate-300 hover:text-white transition-colors"
                        title={soundOn ? 'Mute Sounds' : 'Unmute Sounds'}
                    >
                        {soundOn ? <Volume2 className="w-5 h-5 text-cyan-400" /> : <VolumeX className="w-5 h-5 text-slate-500" />}
                    </button>

                    {/* Fullscreen Toggle */}
                    <button
                        onClick={toggleFullscreen}
                        className="p-2.5 rounded-lg bg-[#071330] hover:bg-blue-900/80 border border-blue-900/60 text-slate-300 hover:text-white transition-colors"
                        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen (Projector Mode)'}
                    >
                        {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5 text-sky-400" />}
                    </button>

                    {/* Exit to normal floor */}
                    <Link
                        href="/"
                        className="px-3.5 py-2 rounded-lg bg-[#071330] hover:bg-blue-900/80 border border-blue-900/60 text-xs font-mono text-slate-200 hover:text-white flex items-center space-x-1.5 transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Interactive Floor</span>
                    </Link>
                </div>
            </header>

            {/* CATEGORIES PROGRESSION BROADCAST RIBBON */}
            <div className="bg-[#050e24]/80 border-b border-blue-900/40 px-6 py-2.5 overflow-x-auto scrollbar-none relative z-10">
                <div className="max-w-[1600px] mx-auto flex items-center justify-between min-w-[900px] space-x-3">
                    {categories.map((cat) => {
                        const isActive = currentCategory?.id === cat.id;
                        const isDone = (cat.sold_count || 0) >= 6;
                        return (
                            <div
                                key={cat.id}
                                className={`flex-1 px-4 py-2 rounded-xl border transition-all text-center ${isActive
                                    ? 'bg-gradient-to-br from-blue-900/80 to-indigo-950/90 border-cyan-400 ring-2 ring-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
                                    : isDone
                                        ? 'bg-[#061026]/50 border-blue-950 text-sky-400/40'
                                        : 'bg-[#071433]/70 border-blue-900/40 text-sky-200/70 hover:border-sky-500/60'
                                    }`}
                            >
                                <div className="flex items-center justify-center space-x-1.5">
                                    <span className="font-mono font-bold text-sm text-white">
                                        CAT {cat.code}
                                    </span>
                                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                                </div>
                                <div className="text-xs font-mono text-sky-300 mt-0.5">
                                    Base {cat.base_price} TK
                                </div>
                                <div className="text-[10px] font-mono text-sky-400/60 mt-0.5">
                                    {cat.sold_count || 0}/6 Drafted
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* MAIN AUDIENCE STADIUM ARENA */}
            <main className="flex-1 max-w-[1600px] w-full mx-auto p-6 lg:p-8 flex flex-col justify-between space-y-8 relative z-10">

                {/* 1. CELEBRATION OVERLAY (SOLD BANNER) */}
                {soldCelebration && (
                    <div className="rounded-2xl p-8 bg-[#061129] border-2 border-emerald-500/80 shadow-[0_0_80px_rgba(16,185,129,0.3)] animate-in fade-in zoom-in duration-300 relative overflow-hidden text-center space-y-4">
                        <div className="flex items-center justify-center space-x-2 text-emerald-400 font-mono text-sm uppercase tracking-widest font-black">
                            <Sparkles className="w-5 h-5 text-emerald-400 animate-spin" />
                            <span>HAMMER DOWN • OFFICIAL CONTRACT SIGNED</span>
                            <Sparkles className="w-5 h-5 text-emerald-400 animate-spin" />
                        </div>
                        <div className="text-6xl sm:text-7xl font-mono font-black text-white tracking-tight">
                            SOLD TO <span style={{ color: soldCelebration.teamColor }}>{soldCelebration.teamName}</span>
                        </div>
                        <div className="text-3xl sm:text-4xl font-mono text-sky-200">
                            {soldCelebration.playerName} • Category {soldCelebration.categoryCode}
                        </div>
                        <div className="inline-block px-6 py-2 rounded-xl bg-[#08183a] border border-emerald-500/40 font-mono font-extrabold text-3xl sm:text-4xl text-emerald-400 shadow-lg">
                            FINAL PRICE: {soldCelebration.soldPrice} TK
                        </div>
                    </div>
                )}

                {/* 2. UNSOLD ALERT BANNER */}
                {unsoldAlert && (
                    <div className="rounded-2xl p-8 bg-[#061129] border-2 border-rose-500/80 shadow-[0_0_80px_rgba(244,63,94,0.3)] animate-in fade-in zoom-in duration-300 text-center space-y-2">
                        <div className="text-rose-400 font-mono text-sm uppercase tracking-widest font-black flex items-center justify-center space-x-2">
                            <XCircle className="w-5 h-5 text-rose-400" />
                            <span>HAMMER DOWN • NO BIDS PLACED</span>
                        </div>
                        <div className="text-5xl sm:text-6xl font-mono font-black text-white">
                            {unsoldAlert.playerName} (Cat {unsoldAlert.categoryCode}) — UNSOLD
                        </div>
                        <div className="text-slate-400 font-mono text-sm">
                            Player moves to re-auction pool.
                        </div>
                    </div>
                )}

                {/* 3. ACTIVE STAGE HERO CARD (IPL 2025 Broadcast Trading Card) */}
                {currentPlayer ? (
                    <div className="space-y-6">
                        <BroadcastPlayerCard
                            player={currentPlayer}
                            timerSeconds={timerSeconds}
                            variant="projector"
                        />

                        {/* Stadium Stage Clock Bar */}
                        <div className="max-w-5xl mx-auto bg-[#061129] rounded-2xl border border-blue-900/50 p-5 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6">
                            <div className="flex items-center space-x-3">
                                <Clock className="w-6 h-6 text-cyan-400" />
                                <div>
                                    <span className="text-xs font-mono uppercase tracking-widest text-sky-400 block font-bold">
                                        AUCTION CLOCK
                                    </span>
                                    <span className="text-xs font-mono text-sky-300/70">
                                        Auto-resets to 20s on every valid bid
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1 w-full max-w-md bg-[#040e24] h-3 rounded-full overflow-hidden border border-blue-900/40">
                                <div
                                    className={`h-full transition-all duration-1000 ${timerSeconds <= 5 ? 'bg-rose-500 shadow-[0_0_12px_#f43f5e]' : timerSeconds <= 10 ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]' : 'bg-gradient-to-r from-blue-500 via-sky-400 to-cyan-400 shadow-[0_0_12px_#38bdf8]'
                                        }`}
                                    style={{ width: `${(timerSeconds / 20) * 100}%` }}
                                />
                            </div>

                            <div className="flex items-center space-x-6">
                                <div className={`text-4xl font-mono font-black ${timerSeconds <= 5 ? 'text-rose-500 animate-pulse' : timerSeconds <= 10 ? 'text-amber-400' : 'text-white'
                                    }`}>
                                    {timerSeconds}<span className="text-xl text-sky-500 font-normal">s</span>
                                </div>
                                <div className="text-right pl-6 border-l border-blue-900/60 font-mono">
                                    <span className="text-[10px] uppercase text-sky-400 block font-bold">NEXT MIN BID</span>
                                    <span className="text-xl font-bold text-cyan-300">
                                        {currentPlayer.next_bid_amount} TK
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Standby / Intermission Display */
                    <div className="bg-[#061129] rounded-3xl border border-blue-900/50 p-16 text-center shadow-2xl space-y-6 my-auto">
                        <div className="w-20 h-20 rounded-3xl bg-[#08183a] border border-blue-700/60 flex items-center justify-center mx-auto text-sky-300 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                            <Radio className="w-10 h-10 animate-pulse text-cyan-400" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-4xl sm:text-5xl font-black font-mono text-white tracking-tight">
                                AUCTION STAGE STANDBY
                            </h2>
                            <p className="text-base text-sky-300/70 font-mono max-w-lg mx-auto">
                                The Chief Auctioneer is preparing the next player for presentation.
                            </p>
                        </div>
                        <div className="inline-block px-5 py-2 rounded-full bg-[#08183a] border border-blue-900/60 text-xs font-mono text-sky-300">
                            Current Queue: Category {currentCategory?.code} • Base Price {currentCategory?.base_price} TK
                        </div>
                    </div>
                )}

                {/* 4. BOTTOM DASHBOARD: LIVE BID TICKER & 6 TEAMS SQUADS */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">

                    {/* Live Bid Stream Ticker (4 cols) */}
                    <div className="lg:col-span-4 bg-[#061129] rounded-2xl border border-blue-900/50 p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-blue-900/60">
                            <div className="flex items-center space-x-2">
                                <TrendingUp className="w-4 h-4 text-cyan-400" />
                                <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                    Real-Time Bid Stream
                                </h3>
                            </div>
                            <span className="text-[10px] font-mono text-sky-400/70">
                                Zero-latency sync
                            </span>
                        </div>

                        <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                            {recentBids.length > 0 ? (
                                recentBids.map((b) => (
                                    <div
                                        key={b.id}
                                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#040e24]/70 border border-blue-900/40 text-xs font-mono"
                                    >
                                        <div className="flex items-center space-x-2.5">
                                            {b.team_logo ? (
                                                <img
                                                    src={b.team_logo}
                                                    alt={b.team_short_code}
                                                    className="w-4 h-4 rounded object-contain bg-blue-950 flex-shrink-0"
                                                />
                                            ) : (
                                                <span
                                                    className="w-2.5 h-2.5 rounded-full"
                                                    style={{ backgroundColor: b.team_color }}
                                                />
                                            )}
                                            <span className="text-sky-400 text-[11px] font-bold">#{b.bid_count}</span>
                                            <span className="font-bold text-white">{b.team_name}</span>
                                        </div>
                                        <span className="font-extrabold text-cyan-300 text-sm">
                                            {b.amount} TK
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8 text-sky-400/60 font-mono text-xs">
                                    Awaiting bids for this player.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* All 6 Teams Stadium Leaderboard (8 cols) */}
                    <div className="lg:col-span-8 bg-[#061129] rounded-2xl border border-blue-900/50 p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-blue-900/60">
                            <div className="flex items-center space-x-2">
                                <Users className="w-4 h-4 text-cyan-400" />
                                <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                    Franchise Standings & Remaining Budgets
                                </h3>
                            </div>
                            <span className="text-[10px] font-mono text-sky-400/70">
                                5,000 TK Initial Cap
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                            {teams.map((t) => {
                                const isLeading = currentPlayer?.current_highest_bidder?.id === t.id;
                                return (
                                    <div
                                        key={t.id}
                                        className={`p-3 rounded-xl border transition-all ${isLeading
                                            ? 'bg-gradient-to-r from-blue-950/90 to-[#0c2452] border-cyan-400 ring-1 ring-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                                            : 'bg-[#040e24]/70 border-blue-900/40 hover:border-sky-500/40'
                                            }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-2">
                                                {t.logo ? (
                                                    <img
                                                        src={t.logo}
                                                        alt={t.name}
                                                        className="w-7 h-7 rounded-lg object-contain bg-blue-950 border border-blue-800 p-0.5 flex-shrink-0"
                                                    />
                                                ) : (
                                                    <span
                                                        className="w-2.5 h-7 rounded-full flex-shrink-0"
                                                        style={{ backgroundColor: t.color }}
                                                    />
                                                )}
                                                <div>
                                                    <div className="font-bold text-white text-xs font-mono truncate max-w-[120px]">
                                                        {t.name}
                                                    </div>
                                                    <div className="text-[10px] text-sky-300/60 font-mono">
                                                        Drafted: {t.squad_count}/9
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right font-mono">
                                                <div className="text-xs font-bold text-cyan-300">
                                                    {t.remaining_budget} TK
                                                </div>
                                                <div className="text-[9px] text-sky-400/70">
                                                    Spent {t.spent_budget}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Category Mini Checklist */}
                                        <div className="flex items-center space-x-0.5 mt-2 pt-2 border-t border-blue-900/50">
                                            {categories.map((c) => {
                                                const hasCat = t.drafted_category_codes?.includes(c.code);
                                                return (
                                                    <span
                                                        key={c.id}
                                                        className={`flex-1 text-center py-0.5 rounded text-[8px] font-mono font-bold ${hasCat
                                                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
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
            </main>
        </div>
    );
}

