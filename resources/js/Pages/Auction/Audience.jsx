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

export default function AudienceScreen({ auction }) {
    // Synchronized auction state
    const [state, setState] = useState(auction.state);
    const [currentPlayer, setCurrentPlayer] = useState(auction.current_player);
    const [currentCategory, setCurrentCategory] = useState(auction.current_category);
    const [categories, setCategories] = useState(auction.categories || []);
    const [teams, setTeams] = useState(auction.teams || []);
    const [recentBids, setRecentBids] = useState(auction.recent_bids || []);
    const [stats, setStats] = useState(auction.stats || {});
    const [timerSeconds, setTimerSeconds] = useState(auction.state.timer_seconds || 20);
    const [isTimerRunning, setIsTimerRunning] = useState(auction.state.is_timer_running || false);
    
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
            document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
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
        } catch (e) {}
    };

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
        <div className="min-h-screen bg-[#070312] text-white flex flex-col font-sans selection:bg-purple-600 selection:text-white overflow-x-hidden select-none relative">
            {/* Subtle background purple ambient glow */}
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(147,51,234,0.18),transparent_65%)] pointer-events-none z-0" />

            <Head title="Audience Big-Screen Live Broadcast - PlayerDraft" />

            {/* BROADCAST TOP CONTROL STRIP */}
            <header className="bg-[#0b041a]/95 border-b border-purple-500/20 px-6 py-3 flex items-center justify-between z-40 backdrop-blur-md shadow-md">
                <div className="flex items-center space-x-6">
                    <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 via-fuchsia-600 to-indigo-700 border border-purple-400/40 text-white font-mono font-black text-lg flex items-center justify-center tracking-tighter shadow-[0_0_15px_rgba(168,85,247,0.4)]">
                            PD
                        </div>
                        <div>
                            <div className="font-mono font-extrabold text-xl tracking-tight text-white flex items-center space-x-2">
                                <span>PLAYER DRAFT</span>
                                <span className="text-purple-600">/</span>
                                <span className="text-xs font-bold uppercase tracking-widest text-fuchsia-300 bg-purple-950/80 border border-purple-500/40 px-2.5 py-0.5 rounded-full shadow-sm">
                                    STADIUM FEED
                                </span>
                            </div>
                            <div className="text-[11px] font-mono text-purple-300/70 flex items-center space-x-2 font-medium">
                                <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-ping"></span>
                                <span>LIVE BROADCAST • 6 TEAMS • 54 PLAYERS</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Clock & Controls */}
                <div className="flex items-center space-x-4">
                    <div className="hidden sm:flex flex-col text-right font-mono pr-4 border-r border-purple-900/60">
                        <span className="text-[10px] text-purple-400 uppercase tracking-widest font-bold">AUCTION TIME</span>
                        <span className="text-sm font-bold text-white">{currentTime}</span>
                    </div>

                    {/* Sound Toggle */}
                    <button
                        onClick={toggleSound}
                        className="p-2.5 rounded-xl bg-[#160733] hover:bg-purple-900/80 border border-purple-800 text-purple-200 hover:text-white transition-all shadow-sm"
                        title={soundOn ? 'Mute Sounds' : 'Unmute Sounds'}
                    >
                        {soundOn ? <Volume2 className="w-5 h-5 text-fuchsia-400" /> : <VolumeX className="w-5 h-5 text-purple-400/50" />}
                    </button>

                    {/* Fullscreen Toggle */}
                    <button
                        onClick={toggleFullscreen}
                        className="p-2.5 rounded-xl bg-[#160733] hover:bg-purple-900/80 border border-purple-800 text-purple-200 hover:text-white transition-all shadow-sm"
                        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen (Projector Mode)'}
                    >
                        {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                    </button>

                    {/* Exit to normal floor */}
                    <Link
                        href="/"
                        className="px-3.5 py-2 rounded-xl bg-[#160733] hover:bg-purple-900/80 border border-purple-800 text-xs font-mono text-purple-200 hover:text-white flex items-center space-x-1.5 transition-all shadow-sm"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Interactive Floor</span>
                    </Link>
                </div>
            </header>

            {/* CATEGORIES PROGRESSION BROADCAST RIBBON */}
            <div className="bg-[#0b041a]/90 border-b border-purple-500/20 px-6 py-2.5 overflow-x-auto scrollbar-none relative z-10">
                <div className="max-w-[1600px] mx-auto flex items-center justify-between min-w-[900px] space-x-3">
                    {categories.map((cat) => {
                        const isActive = currentCategory?.id === cat.id;
                        const isDone = (cat.sold_count || 0) >= 6;
                        return (
                            <div
                                key={cat.id}
                                className={`flex-1 px-4 py-2 rounded-xl border transition-all text-center ${
                                    isActive
                                        ? 'bg-gradient-to-br from-purple-900/80 to-indigo-950/90 border-purple-400 ring-2 ring-purple-400/50 shadow-[0_0_20px_rgba(168,85,247,0.35)]'
                                        : isDone
                                        ? 'bg-[#100522]/50 border-purple-950 text-purple-400/40'
                                        : 'bg-[#130728]/70 border-purple-900/40 text-purple-300/70 hover:border-purple-600/60'
                                }`}
                            >
                                <div className="flex items-center justify-center space-x-1.5">
                                    <span className="font-mono font-bold text-sm text-white">
                                        CAT {cat.code}
                                    </span>
                                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                                </div>
                                <div className="text-xs font-mono text-purple-300 mt-0.5">
                                    Base {cat.base_price} TK
                                </div>
                                <div className="text-[10px] font-mono text-purple-400/60 mt-0.5">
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
                    <div className="rounded-2xl p-8 bg-[#0f0622] border-2 border-emerald-500/80 shadow-[0_0_80px_rgba(16,185,129,0.3)] animate-in fade-in zoom-in duration-300 relative overflow-hidden text-center space-y-4">
                        <div className="flex items-center justify-center space-x-2 text-emerald-400 font-mono text-sm uppercase tracking-widest font-black">
                            <Sparkles className="w-5 h-5 text-emerald-400 animate-spin" />
                            <span>HAMMER DOWN • OFFICIAL CONTRACT SIGNED</span>
                            <Sparkles className="w-5 h-5 text-emerald-400 animate-spin" />
                        </div>
                        <div className="text-6xl sm:text-7xl font-mono font-black text-white tracking-tight">
                            SOLD TO <span style={{ color: soldCelebration.teamColor }}>{soldCelebration.teamName}</span>
                        </div>
                        <div className="text-3xl sm:text-4xl font-mono text-purple-200">
                            {soldCelebration.playerName} • Category {soldCelebration.categoryCode}
                        </div>
                        <div className="inline-block px-6 py-2 rounded-xl bg-purple-950/80 border border-purple-700/60 font-mono font-extrabold text-3xl sm:text-4xl text-emerald-400">
                            FINAL PRICE: {soldCelebration.soldPrice} TK
                        </div>
                    </div>
                )}

                {/* 2. UNSOLD ALERT BANNER */}
                {unsoldAlert && (
                    <div className="rounded-2xl p-8 bg-[#0f0622] border-2 border-rose-500/80 shadow-[0_0_80px_rgba(244,63,94,0.3)] animate-in fade-in zoom-in duration-300 text-center space-y-2">
                        <div className="text-rose-400 font-mono text-sm uppercase tracking-widest font-black flex items-center justify-center space-x-2">
                            <XCircle className="w-5 h-5 text-rose-400" />
                            <span>HAMMER DOWN • NO BIDS PLACED</span>
                        </div>
                        <div className="text-5xl sm:text-6xl font-mono font-black text-white">
                            {unsoldAlert.playerName} (Cat {unsoldAlert.categoryCode}) — UNSOLD
                        </div>
                        <div className="text-purple-300/70 font-mono text-sm">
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
                        <div className="max-w-5xl mx-auto bg-[#0f0622] rounded-2xl border border-purple-500/25 p-5 shadow-[0_4px_30px_rgba(15,6,34,0.9)] flex flex-col sm:flex-row items-center justify-between gap-6">
                            <div className="flex items-center space-x-3">
                                <Clock className="w-6 h-6 text-fuchsia-400" />
                                <div>
                                    <span className="text-xs font-mono uppercase tracking-widest text-purple-400 block font-bold">
                                        AUCTION CLOCK
                                    </span>
                                    <span className="text-xs font-mono text-purple-300/70">
                                        Auto-resets to 20s on every valid bid
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1 w-full max-w-md bg-purple-950/80 h-3 rounded-full overflow-hidden border border-purple-900/50">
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

                            <div className="flex items-center space-x-6">
                                <div className={`text-4xl font-mono font-black ${
                                    timerSeconds <= 5 ? 'text-rose-500 animate-pulse' : timerSeconds <= 10 ? 'text-amber-400' : 'text-white'
                                }`}>
                                    {timerSeconds}<span className="text-xl text-purple-400/60 font-normal">s</span>
                                </div>
                                <div className="text-right pl-6 border-l border-purple-900/60 font-mono">
                                    <span className="text-[10px] uppercase text-purple-400 block font-bold">NEXT MIN BID</span>
                                    <span className="text-xl font-bold text-fuchsia-300">
                                        {currentPlayer.next_bid_amount} TK
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Standby / Intermission Display */
                    <div className="bg-[#0f0622] rounded-3xl border border-purple-500/30 p-16 text-center shadow-2xl space-y-6 my-auto relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.12),transparent_70%)] pointer-events-none" />
                        <div className="w-20 h-20 rounded-3xl bg-[#160733] border border-purple-700/60 flex items-center justify-center mx-auto text-purple-300 shadow-[0_0_25px_rgba(168,85,247,0.3)]">
                            <Radio className="w-10 h-10 animate-pulse text-fuchsia-400" />
                        </div>
                        <div className="space-y-2 relative z-10">
                            <h2 className="text-4xl sm:text-5xl font-black font-mono text-white tracking-tight">
                                AUCTION STAGE STANDBY
                            </h2>
                            <p className="text-base text-purple-300/70 font-mono max-w-lg mx-auto">
                                The Chief Auctioneer is preparing the next player for presentation.
                            </p>
                        </div>
                        <div className="inline-block px-5 py-2 rounded-full bg-[#160733] border border-purple-800 text-xs font-mono text-purple-300 relative z-10">
                            Current Queue: Category {currentCategory?.code} • Base Price {currentCategory?.base_price} TK
                        </div>
                    </div>
                )}

                {/* 4. BOTTOM DASHBOARD: LIVE BID TICKER & 6 TEAMS SQUADS */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">

                    {/* Live Bid Stream Ticker (4 cols) */}
                    <div className="lg:col-span-4 bg-[#0f0622] rounded-2xl border border-purple-500/25 p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
                            <div className="flex items-center space-x-2">
                                <TrendingUp className="w-4 h-4 text-fuchsia-400" />
                                <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                    Real-Time Bid Stream
                                </h3>
                            </div>
                            <span className="text-[10px] font-mono text-purple-400/80 font-bold">
                                Zero-latency sync
                            </span>
                        </div>

                        <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                            {recentBids.length > 0 ? (
                                recentBids.map((b) => (
                                    <div 
                                        key={b.id}
                                        className="flex items-center justify-between p-2.5 rounded-xl bg-[#14072c]/80 border border-purple-900/40 text-xs font-mono"
                                    >
                                        <div className="flex items-center space-x-2.5">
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
                                            <span className="text-purple-400 font-bold text-[11px]">#{b.bid_count}</span>
                                            <span className="font-bold text-white">{b.team_name}</span>
                                        </div>
                                        <span className="font-extrabold text-fuchsia-300 text-sm">
                                            {b.amount} TK
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8 text-purple-400/50 font-mono text-xs">
                                    Awaiting bids for this player.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* All 6 Teams Stadium Leaderboard (8 cols) */}
                    <div className="lg:col-span-8 bg-[#0f0622] rounded-2xl border border-purple-500/25 p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-purple-900/60">
                            <div className="flex items-center space-x-2">
                                <Users className="w-4 h-4 text-fuchsia-400" />
                                <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                    Franchise Standings & Remaining Budgets
                                </h3>
                            </div>
                            <span className="text-[10px] font-mono text-purple-400/80 font-bold">
                                5,000 TK Initial Cap
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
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
                                            <div className="flex items-center space-x-2">
                                                {t.logo ? (
                                                    <img 
                                                        src={t.logo} 
                                                        alt={t.name} 
                                                        className="w-7 h-7 rounded-lg object-contain bg-purple-950 border border-purple-800 p-0.5 flex-shrink-0"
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
                                                    <div className="text-[10px] text-purple-300/60 font-mono">
                                                        Drafted: {t.squad_count}/9
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right font-mono">
                                                <div className="text-xs font-bold text-fuchsia-300">
                                                    {t.remaining_budget} TK
                                                </div>
                                                <div className="text-[9px] text-purple-400/70">
                                                    Spent {t.spent_budget}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Category Mini Checklist */}
                                        <div className="flex items-center space-x-0.5 mt-2 pt-2 border-t border-purple-900/50">
                                            {categories.map((c) => {
                                                const hasCat = t.drafted_category_codes?.includes(c.code);
                                                return (
                                                    <span
                                                        key={c.id}
                                                        className={`flex-1 text-center py-0.5 rounded text-[8px] font-mono font-bold ${
                                                            hasCat 
                                                                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40' 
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
            </main>
        </div>
    );
}

