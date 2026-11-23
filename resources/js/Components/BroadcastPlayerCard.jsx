import React from 'react';
import { Flame, CheckCircle2, Trophy, Clock, Sparkles } from 'lucide-react';

/**
 * Professional Cricket Auction Broadcast Player Card
 * Replicating official Star Sports / IPL Auction TV Graphic
 * in an elite Royal Purple & Electric Violet esports aesthetic.
 */
export default function BroadcastPlayerCard({ 
    player, 
    timerSeconds = null, 
    variant = 'standard' // 'standard' (Auction Floor) | 'projector' (Audience Big Screen) | 'compact'
}) {
    if (!player) return null;

    const isSold = player.status === 'SOLD';
    const isLeading = Boolean(player.current_highest_bidder);
    const leadingTeam = player.current_highest_bidder || (isSold ? player.sold_to_team : null);
    
    const displayAmount = player.current_bid 
        ? player.current_bid 
        : isSold 
        ? (player.sold_price || player.current_bid || player.opening_bid)
        : player.opening_bid;

    const isProjector = variant === 'projector';

    return (
        <div className={`relative w-full rounded-2xl overflow-hidden shadow-[0_15px_50px_rgba(88,28,135,0.4)] border border-purple-500/40 transition-all duration-300 ${
            isProjector ? 'max-w-5xl mx-auto' : 'w-full'
        }`}>
            {/* Split 2-Panel Card Container */}
            <div className="relative bg-gradient-to-br from-[#ffffff] via-[#fcfaff] to-[#f5f0ff] text-slate-900 flex flex-col md:flex-row items-stretch min-h-[380px] md:min-h-[420px] overflow-hidden">
                
                {/* ======================================================== */}
                {/* 1. LEFT PANEL: DATA, BID RIBBON, NAME, STATS & TEAM */}
                {/* ======================================================== */}
                <div className="relative flex-1 p-5 sm:p-7 md:p-8 flex flex-col justify-between z-10">
                    
                    {/* Halftone Dot Grid Accents (Top Left) */}
                    <div className="absolute top-3 left-3 opacity-25 pointer-events-none">
                        <svg width="70" height="70" viewBox="0 0 70 70" fill="#7c3aed">
                            {[0, 14, 28, 42, 56].map((x) =>
                                [0, 14, 28, 42, 56].map((y) => (
                                    <circle key={`${x}-${y}`} cx={x + 7} cy={y + 7} r="2.5" />
                                ))
                            )}
                        </svg>
                    </div>

                    {/* Halftone Dot Grid Accents (Center Circle) */}
                    <div className="absolute top-1/2 right-4 -translate-y-1/2 opacity-15 pointer-events-none hidden sm:block">
                        <svg width="100" height="100" viewBox="0 0 100 100" fill="#6d28d9">
                            {[10, 26, 42, 58, 74, 90].map((x) =>
                                [10, 26, 42, 58, 74, 90].map((y) => (
                                    <circle key={`${x}-${y}`} cx={x} cy={y} r="2" />
                                ))
                            )}
                        </svg>
                    </div>

                    {/* TOP SECTION: Tournament Emblem + Vertical "AUCTION" + Category Tag */}
                    <div className="flex items-start justify-between relative z-10">
                        <div className="flex items-center space-x-3">
                            {/* Iconic Cricketer Batsman Silhouette Crest */}
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 via-fuchsia-600 to-indigo-800 p-2 shadow-md flex items-center justify-center flex-shrink-0 border border-purple-400/40">
                                <svg viewBox="0 0 24 24" fill="white" className="w-8 h-8 drop-shadow">
                                    <circle cx="12" cy="4" r="2" />
                                    <path d="M15 8l-3 4-2-2-4 4 1.5 1.5L10 13l2 2 4-6z" />
                                    <path d="M19 3l-3 3 1.5 1.5L20.5 4.5 19 3z" />
                                </svg>
                            </div>

                            {/* Tournament & Year */}
                            <div>
                                <div className="text-[10px] font-mono uppercase tracking-widest text-purple-900 font-extrabold leading-none">
                                    PREMIER DRAFT
                                </div>
                                <div className="text-xl font-black font-mono tracking-tighter text-purple-950 leading-tight">
                                    2025
                                </div>
                            </div>

                            {/* Vertical Rotated "AUCTION" Text */}
                            <div className="border-l-2 border-purple-300 pl-2 ml-1">
                                <span className="text-[11px] font-black font-mono tracking-[0.25em] text-purple-700 uppercase [writing-mode:vertical-lr] rotate-180 inline-block">
                                    AUCTION
                                </span>
                            </div>
                        </div>

                        {/* Category & Base Price Badge */}
                        <div className="text-right">
                            <span className="inline-block px-3 py-1 rounded-md bg-gradient-to-r from-purple-900 via-purple-950 to-indigo-950 text-purple-100 font-mono text-[11px] font-black tracking-wider uppercase shadow border border-purple-700/50">
                                CATEGORY {player.category_code || player.category?.code}
                            </span>
                            <div className="text-[11px] font-mono text-purple-950/80 font-bold mt-1">
                                BASE: <span className="text-purple-950 font-black">{player.base_price || player.category?.base_price} TK</span>
                            </div>
                        </div>
                    </div>

                    {/* ======================================================== */}
                    {/* MIDDLE SECTION: THE GIANT BID AMOUNT ANGLED RIBBON */}
                    {/* ======================================================== */}
                    <div className="my-4 relative z-10">
                        <div 
                            className="relative inline-block py-2.5 px-6 sm:px-8 bg-gradient-to-r from-[#4c1d95] via-[#6d28d9] to-[#3b0764] text-white shadow-2xl rounded-r-lg"
                            style={{
                                clipPath: 'polygon(0 0, 100% 0, calc(100% - 28px) 100%, 0 100%)',
                                paddingRight: '3rem'
                            }}
                        >
                            <div className="flex items-baseline space-x-2">
                                <span className="text-2xl sm:text-3xl font-black opacity-95 text-purple-200">
                                    ৳
                                </span>
                                <span className="text-4xl sm:text-5xl lg:text-6xl font-black font-sans tracking-tight text-white drop-shadow-md">
                                    {displayAmount?.toLocaleString()}
                                </span>
                                <span className="text-lg sm:text-xl font-black tracking-wider text-fuchsia-200 uppercase font-sans">
                                    TK
                                </span>
                            </div>
                            
                            {/* Bid State Label */}
                            <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-widest text-fuchsia-200 font-extrabold mt-0.5 flex items-center space-x-1.5">
                                {isSold ? (
                                    <>
                                        <Sparkles className="w-3 h-3 text-emerald-300" />
                                        <span>★ SOLD HAMMER PRICE</span>
                                    </>
                                ) : player.current_bid ? (
                                    <>
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
                                        <span>● CURRENT HIGHEST BID</span>
                                    </>
                                ) : (
                                    <>
                                        <span className="w-2 h-2 rounded-full bg-purple-300 inline-block" />
                                        <span>○ OPENING CALL • AWAITING BIDS</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ======================================================== */}
                    {/* PLAYER IDENTITY: NAME, ACCENT LINE & NATIONALITY */}
                    {/* ======================================================== */}
                    <div className="relative z-10 space-y-1">
                        {/* Jersey Number & Role Pill */}
                        <div className="flex items-center space-x-2">
                            <span className="px-2 py-0.5 rounded bg-purple-100 border border-purple-300 font-mono text-[10px] font-extrabold text-purple-900 uppercase">
                                #{player.jersey_number || '00'} • {player.role}
                            </span>
                            <span className="text-purple-900/70 font-mono text-[11px] font-semibold">
                                {player.batting_style} {player.bowling_style ? `• ${player.bowling_style}` : ''}
                            </span>
                        </div>

                        {/* Player Full Name (Bold Italic Condensed font, directly matching reference image) */}
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black italic tracking-tighter text-slate-900 uppercase font-sans leading-none drop-shadow-sm pt-1">
                            {player.name}
                        </h1>

                        {/* Solid Accent Line directly beneath Name */}
                        <div className="h-1.5 w-full bg-gradient-to-r from-purple-700 via-fuchsia-600 to-indigo-800 rounded-full mt-2" />

                        {/* Country / Nationality with wide tracking */}
                        <div className="text-xs sm:text-sm font-black font-sans tracking-[0.25em] text-slate-800 uppercase pt-1">
                            {player.nationality || 'BANGLADESH'}
                        </div>
                    </div>

                    {/* Cricket Career Stats Strip */}
                    <div className="grid grid-cols-4 gap-2 pt-3 relative z-10">
                        <div className="bg-purple-50/80 border border-purple-200/80 rounded-lg p-1.5 text-center shadow-sm">
                            <div className="text-[9px] uppercase font-mono text-purple-800 font-bold">Mat</div>
                            <div className="font-mono font-black text-xs sm:text-sm text-purple-950">{player.matches_played ?? 0}</div>
                        </div>
                        <div className="bg-purple-50/80 border border-purple-200/80 rounded-lg p-1.5 text-center shadow-sm">
                            <div className="text-[9px] uppercase font-mono text-purple-800 font-bold">Runs</div>
                            <div className="font-mono font-black text-xs sm:text-sm text-purple-950">{player.runs ?? 0}</div>
                        </div>
                        <div className="bg-purple-50/80 border border-purple-200/80 rounded-lg p-1.5 text-center shadow-sm">
                            <div className="text-[9px] uppercase font-mono text-purple-800 font-bold">SR</div>
                            <div className="font-mono font-black text-xs sm:text-sm text-fuchsia-700">{player.strike_rate ?? 0}</div>
                        </div>
                        <div className="bg-purple-50/80 border border-purple-200/80 rounded-lg p-1.5 text-center shadow-sm">
                            <div className="text-[9px] uppercase font-mono text-purple-800 font-bold">Wkts</div>
                            <div className="font-mono font-black text-xs sm:text-sm text-purple-950">{player.wickets ?? 0}</div>
                        </div>
                    </div>

                    {/* ======================================================== */}
                    {/* BOTTOM BANNER: SOLD TO / LEADING BIDDER TRAPEZOID RIBBON */}
                    {/* ======================================================== */}
                    <div className="mt-4 -mx-5 sm:-mx-7 md:-mx-8 -mb-5 sm:-mb-7 md:-mb-8 relative z-20">
                        {/* Dot Matrix accent below banner */}
                        <div className="absolute -top-3 left-6 opacity-30 pointer-events-none z-0">
                            <svg width="120" height="24" viewBox="0 0 120 24" fill="#9333ea">
                                {[0, 16, 32, 48, 64, 80, 96, 112].map((x) =>
                                    [0, 12].map((y) => (
                                        <circle key={`b-${x}-${y}`} cx={x + 4} cy={y + 4} r="2" />
                                    ))
                                )}
                            </svg>
                        </div>

                        <div 
                            className="bg-gradient-to-r from-[#17092e] via-[#240e48] to-[#120526] text-white px-6 py-3.5 border-t-2 border-purple-500 flex items-center justify-between relative z-10 shadow-lg"
                            style={{
                                clipPath: 'polygon(0 0, calc(100% - 24px) 0, 100% 100%, 0 100%)',
                            }}
                        >
                            <div className="flex items-center space-x-3.5">
                                {/* Team Logo / Emblem */}
                                {leadingTeam?.logo ? (
                                    <img 
                                        src={leadingTeam.logo} 
                                        alt={leadingTeam.name} 
                                        className="w-11 h-11 rounded-lg object-contain bg-purple-950/90 border border-purple-500/40 p-1 flex-shrink-0 shadow-lg"
                                    />
                                ) : leadingTeam ? (
                                    <div 
                                        className="w-11 h-11 rounded-lg flex items-center justify-center font-mono font-black text-xs text-white flex-shrink-0 shadow-lg"
                                        style={{ backgroundColor: leadingTeam.color || '#7c3aed' }}
                                    >
                                        {leadingTeam.short_code || 'TM'}
                                    </div>
                                ) : (
                                    <div className="w-11 h-11 rounded-lg bg-purple-950/80 border border-purple-800/60 flex items-center justify-center text-purple-400 flex-shrink-0">
                                        <Trophy className="w-6 h-6 text-fuchsia-400" />
                                    </div>
                                )}

                                <div>
                                    <div className="text-[11px] font-sans uppercase tracking-widest text-fuchsia-400 font-black flex items-center space-x-1.5">
                                        {isSold ? (
                                            <>
                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                                <span>SOLD TO</span>
                                            </>
                                        ) : leadingTeam ? (
                                            <>
                                                <Flame className="w-3.5 h-3.5 text-amber-400" />
                                                <span>LEADING BIDDER</span>
                                            </>
                                        ) : (
                                            <span>AUCTION STAGE OPEN</span>
                                        )}
                                    </div>
                                    <div className="text-lg sm:text-xl font-black font-sans text-white tracking-wide uppercase truncate max-w-xs drop-shadow-sm">
                                        {leadingTeam ? leadingTeam.name : 'WAITING FOR FIRST BID'}
                                    </div>
                                </div>
                            </div>

                            {/* Next Minimum Bid Pill */}
                            {!isSold && player.next_bid_amount && (
                                <div className="text-right font-mono pr-8 hidden sm:block">
                                    <span className="text-[10px] uppercase text-purple-300 block font-bold">NEXT MIN BID</span>
                                    <span className="text-sm font-extrabold text-white">
                                        +{player.current_bid ? '50' : '0'} ➔ <span className="text-fuchsia-300 font-black">{player.next_bid_amount} TK</span>
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                </div>

                {/* ======================================================== */}
                {/* 2. RIGHT PANEL: PLAYER IMAGE CUTOUT WITH ANGLED FRAME */}
                {/* ======================================================== */}
                <div 
                    className="relative w-full md:w-[46%] lg:w-[48%] min-h-[320px] md:min-h-full bg-gradient-to-tr from-[#0a0316] via-[#14062a] to-[#250a4c] flex items-end justify-center overflow-hidden border-t md:border-t-0 md:border-l-4 border-purple-500 shadow-2xl"
                    style={{
                        clipPath: 'polygon(10% 0, 100% 0, 100% 100%, 0% 100%)',
                    }}
                >
                    {/* Halftone Dot Matrix in Stadium Lighting (Top Right) */}
                    <div className="absolute top-4 right-4 opacity-35 pointer-events-none">
                        <svg width="90" height="90" viewBox="0 0 90 90" fill="#c084fc">
                            {[0, 15, 30, 45, 60, 75].map((x) =>
                                [0, 15, 30, 45, 60, 75].map((y) => (
                                    <circle key={`r-${x}-${y}`} cx={x + 7} cy={y + 7} r="2" />
                                ))
                            )}
                        </svg>
                    </div>

                    {/* Dramatic Stadium Spotlight Radial Glow behind player */}
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(168,85,247,0.45)_0%,_transparent_70%)] pointer-events-none" />

                    {/* Diagonal Slash Accent Line */}
                    <div className="absolute top-0 bottom-0 left-3 w-1.5 bg-gradient-to-b from-fuchsia-400 via-purple-500 to-indigo-700 opacity-90 shadow-[0_0_10px_#a855f7]" />

                    {/* Player Image or Professional Silhouette */}
                    {player.image_url ? (
                        <img 
                            src={player.image_url} 
                            alt={player.name}
                            className="relative z-10 w-full h-full max-h-[460px] object-cover object-top drop-shadow-[0_15px_30px_rgba(0,0,0,0.9)] transition-transform duration-500 hover:scale-105"
                        />
                    ) : (
                        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-8 text-center">
                            {/* Stylized Action Cricket Batsman Silhouette */}
                            <svg viewBox="0 0 100 100" fill="none" className="w-48 h-48 opacity-70 text-purple-400 stroke-current drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]">
                                <circle cx="50" cy="22" r="8" strokeWidth="2.5" />
                                <path d="M50 30 L45 52 L35 70 M45 52 L60 68 L68 90" strokeWidth="3" strokeLinecap="round" />
                                <path d="M45 40 L65 34 L78 20" strokeWidth="3.5" strokeLinecap="round" />
                                <path d="M78 20 L86 10" strokeWidth="4.5" strokeLinecap="round" />
                            </svg>
                            <span className="font-mono font-extrabold text-xs uppercase tracking-widest text-fuchsia-300 mt-2">
                                {player.name}
                            </span>
                        </div>
                    )}

                    {/* Soft gradient fade at bottom of image for seamless blend */}
                    <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0a0316] via-[#0a0316]/60 to-transparent z-20 pointer-events-none" />

                    {/* Broadcaster Logo Badge (Bottom Right) */}
                    <div className="absolute bottom-4 right-4 z-30">
                        <div className="px-3 py-1.5 rounded-lg bg-[#0d041d]/90 border border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.3)] flex items-center space-x-1.5 backdrop-blur-sm">
                            <span className="w-2 h-2 rounded-full bg-fuchsia-500 animate-ping inline-block shadow-[0_0_8px_#d946ef]" />
                            <span className="font-mono font-black text-[10px] tracking-widest text-white uppercase">
                                CRICKET DRAFT
                            </span>
                            <span className="text-[10px] font-black text-fuchsia-400">
                                LIVE
                            </span>
                        </div>
                    </div>

                    {/* Timer Clock Float (If provided) */}
                    {timerSeconds !== null && (
                        <div className="absolute top-4 left-6 z-30">
                            <div className={`px-3 py-1.5 rounded-full font-mono font-black text-xs shadow-xl border backdrop-blur-md flex items-center space-x-1.5 ${
                                timerSeconds <= 5 
                                    ? 'bg-rose-950/95 border-rose-500 text-rose-300 animate-pulse shadow-[0_0_15px_#f43f5e]' 
                                    : timerSeconds <= 10 
                                    ? 'bg-amber-950/95 border-amber-500 text-amber-300 shadow-[0_0_15px_#f59e0b]' 
                                    : 'bg-[#180833]/95 border-purple-500 text-purple-200'
                            }`}>
                                <Clock className="w-3.5 h-3.5" />
                                <span>{timerSeconds}s</span>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}
