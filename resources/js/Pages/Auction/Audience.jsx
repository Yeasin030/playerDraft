import React, { useState, useEffect, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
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
        <div className="min-h-screen bg-black text-white flex flex-col font-sans selection:bg-zinc-800 overflow-x-hidden select-none">
            <Head title="Audience Big-Screen Live Broadcast - PlayerDraft" />

            {/* BROADCAST TOP CONTROL STRIP */}
            <header className="bg-zinc-950 border-b border-zinc-800 px-6 py-3 flex items-center justify-between z-40">
                <div className="flex items-center space-x-6">
                    <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded bg-white text-black font-mono font-black text-lg flex items-center justify-center tracking-tighter">
                            PD
                        </div>
                        <div>
                            <div className="font-mono font-extrabold text-xl tracking-tight text-white flex items-center space-x-2">
                                <span>PLAYER DRAFT</span>
                                <span className="text-zinc-600">/</span>
                                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded">
                                    STADIUM FEED
                                </span>
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500 flex items-center space-x-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                <span>LIVE BROADCAST • 6 TEAMS • 54 PLAYERS</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Clock & Controls */}
                <div className="flex items-center space-x-4">
                    <div className="hidden sm:flex flex-col text-right font-mono pr-4 border-r border-zinc-800">
                        <span className="text-[10px] text-zinc-500 uppercase tracking-widest">AUCTION TIME</span>
                        <span className="text-sm font-bold text-white">{currentTime}</span>
                    </div>

                    {/* Sound Toggle */}
                    <button
                        onClick={toggleSound}
                        className="p-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-colors"
                        title={soundOn ? 'Mute Sounds' : 'Unmute Sounds'}
                    >
                        {soundOn ? <Volume2 className="w-5 h-5 text-emerald-400" /> : <VolumeX className="w-5 h-5 text-zinc-500" />}
                    </button>

                    {/* Fullscreen Toggle */}
                    <button
                        onClick={toggleFullscreen}
                        className="p-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-colors"
                        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen (Projector Mode)'}
                    >
                        {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                    </button>

                    {/* Exit to normal floor */}
                    <Link
                        href="/"
                        className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-300 hover:text-white flex items-center space-x-1.5 transition-colors"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Interactive Floor</span>
                    </Link>
                </div>
            </header>

            {/* CATEGORIES PROGRESSION BROADCAST RIBBON */}
            <div className="bg-zinc-950/80 border-b border-zinc-850 px-6 py-2.5 overflow-x-auto scrollbar-none">
                <div className="max-w-[1600px] mx-auto flex items-center justify-between min-w-[900px] space-x-3">
                    {categories.map((cat) => {
                        const isActive = currentCategory?.id === cat.id;
                        const isDone = (cat.sold_count || 0) >= 6;
                        return (
                            <div
                                key={cat.id}
                                className={`flex-1 px-4 py-2 rounded-lg border transition-all text-center ${
                                    isActive
                                        ? 'bg-zinc-900 border-white ring-2 ring-white/50 shadow-[0_0_20px_rgba(255,255,255,0.2)]'
                                        : isDone
                                        ? 'bg-zinc-950/40 border-zinc-850 text-zinc-600'
                                        : 'bg-zinc-950 border-zinc-850 text-zinc-400'
                                }`}
                            >
                                <div className="flex items-center justify-center space-x-1.5">
                                    <span className="font-mono font-bold text-sm text-white">
                                        CAT {cat.code}
                                    </span>
                                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                                </div>
                                <div className="text-xs font-mono text-zinc-400 mt-0.5">
                                    Base {cat.base_price} TK
                                </div>
                                <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                                    {cat.sold_count || 0}/6 Drafted
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* MAIN AUDIENCE STADIUM ARENA */}
            <main className="flex-1 max-w-[1600px] w-full mx-auto p-6 lg:p-8 flex flex-col justify-between space-y-8">

                {/* 1. CELEBRATION OVERLAY (SOLD BANNER) */}
                {soldCelebration && (
                    <div className="rounded-2xl p-8 bg-zinc-950 border-2 border-emerald-500/80 shadow-[0_0_80px_rgba(16,185,129,0.3)] animate-in fade-in zoom-in duration-300 relative overflow-hidden text-center space-y-4">
                        <div className="flex items-center justify-center space-x-2 text-emerald-400 font-mono text-sm uppercase tracking-widest font-black">
                            <Sparkles className="w-5 h-5 text-emerald-400 animate-spin" />
                            <span>HAMMER DOWN • OFFICIAL CONTRACT SIGNED</span>
                            <Sparkles className="w-5 h-5 text-emerald-400 animate-spin" />
                        </div>
                        <div className="text-6xl sm:text-7xl font-mono font-black text-white tracking-tight">
                            SOLD TO <span style={{ color: soldCelebration.teamColor }}>{soldCelebration.teamName}</span>
                        </div>
                        <div className="text-3xl sm:text-4xl font-mono text-zinc-300">
                            {soldCelebration.playerName} • Category {soldCelebration.categoryCode}
                        </div>
                        <div className="inline-block px-6 py-2 rounded-xl bg-zinc-900 border border-zinc-700 font-mono font-extrabold text-3xl sm:text-4xl text-emerald-400">
                            FINAL PRICE: {soldCelebration.soldPrice} TK
                        </div>
                    </div>
                )}

                {/* 2. UNSOLD ALERT BANNER */}
                {unsoldAlert && (
                    <div className="rounded-2xl p-8 bg-zinc-950 border-2 border-rose-500/80 shadow-[0_0_80px_rgba(244,63,94,0.3)] animate-in fade-in zoom-in duration-300 text-center space-y-2">
                        <div className="text-rose-400 font-mono text-sm uppercase tracking-widest font-black flex items-center justify-center space-x-2">
                            <XCircle className="w-5 h-5 text-rose-400" />
                            <span>HAMMER DOWN • NO BIDS PLACED</span>
                        </div>
                        <div className="text-5xl sm:text-6xl font-mono font-black text-white">
                            {unsoldAlert.playerName} (Cat {unsoldAlert.categoryCode}) — UNSOLD
                        </div>
                        <div className="text-zinc-400 font-mono text-sm">
                            Player moves to re-auction pool.
                        </div>
                    </div>
                )}

                {/* 3. ACTIVE STAGE HERO CARD */}
                {currentPlayer ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                        
                        {/* Player Profile & Stats Presentation (7 cols) */}
                        <div className="lg:col-span-7 bg-zinc-950 rounded-2xl border border-zinc-800 p-8 shadow-2xl flex flex-col justify-between space-y-6 relative overflow-hidden">
                            <div className="space-y-4">
                                <div className="flex items-center space-x-3">
                                    <span className="px-3.5 py-1.5 rounded-lg bg-white text-black font-mono font-black text-xs uppercase tracking-wider">
                                        CATEGORY {currentPlayer.category_code}
                                    </span>
                                    <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
                                        Base Reserve: <strong className="text-white">{currentPlayer.base_price} TK</strong>
                                    </span>
                                    <span className="text-zinc-700">•</span>
                                    <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
                                        Opening: <strong className="text-emerald-400">{currentPlayer.opening_bid} TK</strong>
                                    </span>
                                </div>

                                <div className="flex items-start space-x-6">
                                    {currentPlayer.image_url ? (
                                        <img 
                                            src={currentPlayer.image_url} 
                                            alt={currentPlayer.name} 
                                            className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl object-cover bg-zinc-900 border-2 border-zinc-700 shadow-2xl flex-shrink-0"
                                        />
                                    ) : (
                                        <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-zinc-900 border-2 border-zinc-800 flex items-center justify-center font-mono font-black text-3xl sm:text-4xl text-zinc-600 shadow-inner flex-shrink-0">
                                            {currentPlayer.name.substring(0, 2).toUpperCase()}
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <div className="text-xs font-mono text-zinc-500 uppercase tracking-widest">
                                            Jersey #{currentPlayer.jersey_number || '00'} • {currentPlayer.nationality}
                                        </div>
                                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black font-mono tracking-tight text-white mt-1 truncate">
                                            {currentPlayer.name}
                                        </h1>
                                        <div className="flex items-center space-x-3 mt-3">
                                            <span className="px-3 py-1 rounded-full bg-zinc-900 border border-zinc-700 font-mono text-sm font-semibold text-zinc-200">
                                                {currentPlayer.role}
                                            </span>
                                            <span className="text-sm font-mono text-zinc-400">
                                                {currentPlayer.batting_style}
                                            </span>
                                            {currentPlayer.bowling_style && (
                                                <>
                                                    <span className="text-zinc-700">•</span>
                                                    <span className="text-sm font-mono text-zinc-400">
                                                        {currentPlayer.bowling_style}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 6 High-Contrast Cricket Stats Pods */}
                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 pt-6 border-t border-zinc-850">
                                <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800 text-center">
                                    <div className="text-[10px] uppercase font-mono text-zinc-500">Matches</div>
                                    <div className="font-mono font-bold text-xl text-white mt-0.5">{currentPlayer.matches_played}</div>
                                </div>
                                <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800 text-center">
                                    <div className="text-[10px] uppercase font-mono text-zinc-500">Runs</div>
                                    <div className="font-mono font-bold text-xl text-white mt-0.5">{currentPlayer.runs}</div>
                                </div>
                                <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800 text-center">
                                    <div className="text-[10px] uppercase font-mono text-zinc-500">Bat Avg</div>
                                    <div className="font-mono font-bold text-xl text-white mt-0.5">{currentPlayer.batting_average}</div>
                                </div>
                                <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800 text-center">
                                    <div className="text-[10px] uppercase font-mono text-zinc-500">Strike Rt</div>
                                    <div className="font-mono font-bold text-xl text-emerald-400 mt-0.5">{currentPlayer.strike_rate}</div>
                                </div>
                                <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800 text-center">
                                    <div className="text-[10px] uppercase font-mono text-zinc-500">Wickets</div>
                                    <div className="font-mono font-bold text-xl text-white mt-0.5">{currentPlayer.wickets}</div>
                                </div>
                                <div className="bg-zinc-900/80 p-3 rounded-xl border border-zinc-800 text-center">
                                    <div className="text-[10px] uppercase font-mono text-zinc-500">Economy</div>
                                    <div className="font-mono font-bold text-xl text-white mt-0.5">{currentPlayer.economy_rate}</div>
                                </div>
                            </div>
                        </div>

                        {/* Colossal Bid Board & Countdown Clock (5 cols) */}
                        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
                            
                            {/* Giant Live Bid Board */}
                            <div className="bg-zinc-950 rounded-2xl border border-zinc-800 p-8 shadow-2xl flex-1 flex flex-col justify-center">
                                <div className="text-xs font-mono uppercase tracking-widest text-zinc-400">
                                    {currentPlayer.current_bid ? 'CURRENT HIGHEST BID' : 'OPENING BID WAITING'}
                                </div>
                                <div className="text-6xl sm:text-8xl font-black font-mono tracking-tight text-white mt-2">
                                    {currentPlayer.current_bid ? `${currentPlayer.current_bid} TK` : `${currentPlayer.opening_bid} TK`}
                                </div>

                                {/* Leading Team Spotlight */}
                                <div className="mt-6 pt-6 border-t border-zinc-850">
                                    {currentPlayer.current_highest_bidder ? (
                                        <div className="flex items-center space-x-4 bg-zinc-900/70 p-4 rounded-xl border border-zinc-800">
                                            {currentPlayer.current_highest_bidder.logo ? (
                                                <img 
                                                    src={currentPlayer.current_highest_bidder.logo} 
                                                    alt={currentPlayer.current_highest_bidder.name} 
                                                    className="w-16 h-16 rounded-xl object-contain bg-zinc-950 border border-zinc-700/80 p-1.5 flex-shrink-0 shadow-lg"
                                                />
                                            ) : (
                                                <span 
                                                    className="w-4 h-14 rounded-full flex-shrink-0"
                                                    style={{ backgroundColor: currentPlayer.current_highest_bidder.color }}
                                                />
                                            )}
                                            <div className="flex-1">
                                                <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center space-x-1.5">
                                                    <Flame className="w-4 h-4 text-emerald-400" />
                                                    <span>LEADING FRANCHISE</span>
                                                </div>
                                                <div className="font-extrabold text-2xl text-white font-mono mt-0.5">
                                                    {currentPlayer.current_highest_bidder.name}
                                                </div>
                                                <div className="text-xs font-mono text-zinc-500">
                                                    Short Code: {currentPlayer.current_highest_bidder.short_code}
                                                </div>
                                            </div>
                                            <div className="text-right font-mono">
                                                <span className="text-xs text-zinc-500 block">NEXT MIN BID</span>
                                                <span className="text-xl font-bold text-white">
                                                    {currentPlayer.next_bid_amount} TK
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center py-4 text-zinc-500 font-mono text-sm">
                                            Bidding opened at {currentPlayer.opening_bid} TK (+50 TK increment).
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Projector Countdown Clock Bar */}
                            <div className="bg-zinc-950 rounded-2xl border border-zinc-800 p-6 shadow-2xl flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <Clock className="w-6 h-6 text-zinc-400" />
                                    <div>
                                        <div className="text-xs font-mono uppercase tracking-widest text-zinc-500">
                                            STAGE TIMER
                                        </div>
                                        <div className="text-xs font-mono text-zinc-400">
                                            Auto-resets on every valid bid
                                        </div>
                                    </div>
                                </div>
                                <div className={`text-6xl font-mono font-black tracking-tighter ${
                                    timerSeconds <= 5 ? 'text-rose-500 animate-pulse scale-110' : timerSeconds <= 10 ? 'text-amber-400' : 'text-white'
                                } transition-all`}>
                                    {timerSeconds}<span className="text-2xl text-zinc-600 font-normal">s</span>
                                </div>
                            </div>
                        </div>

                    </div>
                ) : (
                    /* Standby / Intermission Display */
                    <div className="bg-zinc-950 rounded-3xl border border-zinc-800 p-16 text-center shadow-2xl space-y-6 my-auto">
                        <div className="w-20 h-20 rounded-3xl bg-zinc-900 border border-zinc-700 flex items-center justify-center mx-auto text-zinc-300">
                            <Radio className="w-10 h-10 animate-pulse text-emerald-400" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-4xl sm:text-5xl font-black font-mono text-white tracking-tight">
                                AUCTION STAGE STANDBY
                            </h2>
                            <p className="text-base text-zinc-400 font-mono max-w-lg mx-auto">
                                The Chief Auctioneer is preparing the next player for presentation.
                            </p>
                        </div>
                        <div className="inline-block px-5 py-2 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-400">
                            Current Queue: Category {currentCategory?.code} • Base Price {currentCategory?.base_price} TK
                        </div>
                    </div>
                )}

                {/* 4. BOTTOM DASHBOARD: LIVE BID TICKER & 6 TEAMS SQUADS */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4">

                    {/* Live Bid Stream Ticker (4 cols) */}
                    <div className="lg:col-span-4 bg-zinc-950 rounded-xl border border-zinc-800 p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-zinc-850">
                            <div className="flex items-center space-x-2">
                                <TrendingUp className="w-4 h-4 text-emerald-400" />
                                <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                    Real-Time Bid Stream
                                </h3>
                            </div>
                            <span className="text-[10px] font-mono text-zinc-500">
                                Zero-latency sync
                            </span>
                        </div>

                        <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                            {recentBids.length > 0 ? (
                                recentBids.map((b) => (
                                    <div 
                                        key={b.id}
                                        className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-850 text-xs font-mono"
                                    >
                                        <div className="flex items-center space-x-2.5">
                                            {b.team_logo ? (
                                                <img 
                                                    src={b.team_logo} 
                                                    alt={b.team_short_code} 
                                                    className="w-4 h-4 rounded object-contain bg-zinc-950 flex-shrink-0"
                                                />
                                            ) : (
                                                <span 
                                                    className="w-2.5 h-2.5 rounded-full"
                                                    style={{ backgroundColor: b.team_color }}
                                                />
                                            )}
                                            <span className="text-zinc-500 text-[11px]">#{b.bid_count}</span>
                                            <span className="font-bold text-white">{b.team_name}</span>
                                        </div>
                                        <span className="font-extrabold text-emerald-400 text-sm">
                                            {b.amount} TK
                                        </span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8 text-zinc-600 font-mono text-xs">
                                    Awaiting bids for this player.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* All 6 Teams Stadium Leaderboard (8 cols) */}
                    <div className="lg:col-span-8 bg-zinc-950 rounded-xl border border-zinc-800 p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-zinc-850">
                            <div className="flex items-center space-x-2">
                                <Users className="w-4 h-4 text-white" />
                                <h3 className="text-xs font-mono uppercase tracking-widest font-bold text-white">
                                    Franchise Standings & Remaining Budgets
                                </h3>
                            </div>
                            <span className="text-[10px] font-mono text-zinc-500">
                                5,000 TK Initial Cap
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                            {teams.map((t) => {
                                const isLeading = currentPlayer?.current_highest_bidder?.id === t.id;
                                return (
                                    <div 
                                        key={t.id}
                                        className={`p-3 rounded-lg border transition-all ${
                                            isLeading 
                                                ? 'bg-zinc-900 border-white ring-1 ring-white/40' 
                                                : 'bg-zinc-900/40 border-zinc-850'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-2">
                                                {t.logo ? (
                                                    <img 
                                                        src={t.logo} 
                                                        alt={t.name} 
                                                        className="w-7 h-7 rounded-lg object-contain bg-zinc-950 border border-zinc-800 p-0.5 flex-shrink-0"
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
                                                    <div className="text-[10px] text-zinc-500 font-mono">
                                                        Drafted: {t.squad_count}/9
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right font-mono">
                                                <div className="text-xs font-bold text-emerald-400">
                                                    {t.remaining_budget} TK
                                                </div>
                                                <div className="text-[9px] text-zinc-500">
                                                    Spent {t.spent_budget}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Category Mini Checklist */}
                                        <div className="flex items-center space-x-0.5 mt-2 pt-2 border-t border-zinc-850">
                                            {categories.map((c) => {
                                                const hasCat = t.drafted_category_codes?.includes(c.code);
                                                return (
                                                    <span
                                                        key={c.id}
                                                        className={`flex-1 text-center py-0.5 rounded text-[8px] font-mono font-bold ${
                                                            hasCat 
                                                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' 
                                                                : 'bg-zinc-950 text-zinc-700 border border-zinc-850'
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

