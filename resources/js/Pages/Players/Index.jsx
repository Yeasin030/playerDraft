import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import { 
    Users, 
    Search, 
    Filter, 
    ArrowLeft, 
    Gavel, 
    CheckCircle2, 
    XCircle, 
    Clock, 
    Flame, 
    ChevronRight 
} from 'lucide-react';

export default function PlayersIndex({ players, categories, auth_user }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [selectedStatus, setSelectedStatus] = useState('ALL');
    const [selectedRole, setSelectedRole] = useState('ALL');

    // Filter players
    const filteredPlayers = players.filter((p) => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.role.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'ALL' || p.category?.code === selectedCategory;
        const matchesStatus = selectedStatus === 'ALL' || p.status === selectedStatus;
        const matchesRole = selectedRole === 'ALL' || p.role === selectedRole;

        return matchesSearch && matchesCategory && matchesStatus && matchesRole;
    });

    const handleBringToStage = (playerId) => {
        router.post(
            route('auction.stage'),
            { player_id: playerId },
            {
                onSuccess: () => router.visit('/'),
            }
        );
    };

    return (
        <div className="min-h-screen bg-black text-zinc-100 flex flex-col font-sans selection:bg-zinc-800">
            <Head title="Player Catalog - PlayerDraft" />
            <Navbar />

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
                    <div>
                        <div className="flex items-center space-x-2 text-xs font-mono text-zinc-500 uppercase tracking-widest mb-1">
                            <Users className="w-3.5 h-3.5 text-zinc-400" />
                            <span>Player Database</span>
                        </div>
                        <h1 className="text-3xl font-extrabold font-mono text-white tracking-tight">
                            54 Official Auction Players
                        </h1>
                        <p className="text-sm text-zinc-400 font-mono mt-1">
                            Strictly 6 players per category (A to I). Ordered by player expertise and tier.
                        </p>
                    </div>

                    <Link
                        href="/"
                        className="self-start md:self-auto px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-300 hover:text-white flex items-center space-x-2 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Return to Live Stage</span>
                    </Link>
                </div>

                {/* Filters Ribbon */}
                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-800 flex flex-col md:flex-row items-center justify-between gap-4">
                    {/* Search Input */}
                    <div className="relative w-full md:w-72">
                        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                        <input
                            type="text"
                            placeholder="Search player name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-zinc-900 border border-zinc-800 focus:border-white focus:ring-0 rounded-lg pl-9 pr-3 py-2 text-xs font-mono text-white placeholder-zinc-500"
                        />
                    </div>

                    {/* Filter Selectors */}
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        {/* Category Filter */}
                        <div className="flex items-center space-x-1.5">
                            <span className="text-[10px] font-mono text-zinc-500 uppercase">Cat:</span>
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-mono text-white py-1.5 px-2.5 focus:border-white focus:ring-0"
                            >
                                <option value="ALL">All Categories</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.code}>
                                        Cat {c.code} ({c.base_price} TK)
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Status Filter */}
                        <div className="flex items-center space-x-1.5">
                            <span className="text-[10px] font-mono text-zinc-500 uppercase">Status:</span>
                            <select
                                value={selectedStatus}
                                onChange={(e) => setSelectedStatus(e.target.value)}
                                className="bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-mono text-white py-1.5 px-2.5 focus:border-white focus:ring-0"
                            >
                                <option value="ALL">All Status</option>
                                <option value="UPCOMING">Upcoming</option>
                                <option value="ON_STAGE">On Stage</option>
                                <option value="SOLD">Sold</option>
                                <option value="UNSOLD">Unsold</option>
                            </select>
                        </div>

                        {/* Role Filter */}
                        <div className="flex items-center space-x-1.5">
                            <span className="text-[10px] font-mono text-zinc-500 uppercase">Role:</span>
                            <select
                                value={selectedRole}
                                onChange={(e) => setSelectedRole(e.target.value)}
                                className="bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-mono text-white py-1.5 px-2.5 focus:border-white focus:ring-0"
                            >
                                <option value="ALL">All Roles</option>
                                <option value="All-Rounder">All-Rounder</option>
                                <option value="Batsman">Batsman</option>
                                <option value="Bowler">Bowler</option>
                                <option value="Wicket-Keeper">Wicket-Keeper</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Players Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredPlayers.map((player) => {
                        const isSold = player.status === 'SOLD';
                        const isUnsold = player.status === 'UNSOLD';
                        const isOnStage = player.status === 'ON_STAGE';

                        return (
                            <div
                                key={player.id}
                                className={`rounded-xl border p-5 flex flex-col justify-between transition-all ${
                                    isOnStage
                                        ? 'bg-zinc-950 border-white shadow-[0_0_20px_rgba(255,255,255,0.15)] ring-1 ring-white/40'
                                        : isSold
                                        ? 'bg-zinc-950/70 border-zinc-850 opacity-90'
                                        : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                                }`}
                            >
                                <div className="space-y-4">
                                    {/* Top Bar: Category Pill & Status Badge */}
                                    <div className="flex items-center justify-between">
                                        <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 font-mono text-[10px] font-bold text-white uppercase tracking-wider">
                                            CAT {player.category?.code} • {player.category?.base_price} TK
                                        </span>

                                        <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 ${
                                            isOnStage 
                                                ? 'bg-emerald-950 border border-emerald-500/50 text-emerald-400 animate-pulse'
                                                : isSold 
                                                ? 'bg-zinc-900 border border-zinc-750 text-zinc-300' 
                                                : isUnsold 
                                                ? 'bg-rose-950/60 border border-rose-800/40 text-rose-400' 
                                                : 'bg-zinc-900 text-zinc-500'
                                        }`}>
                                            {isOnStage && <Flame className="w-3 h-3 text-emerald-400" />}
                                            {isSold && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                                            {isUnsold && <XCircle className="w-3 h-3 text-rose-400" />}
                                            <span>{player.status}</span>
                                        </span>
                                    </div>

                                    {/* Player Name & Role */}
                                    <div>
                                        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                                            #{player.jersey_number || '00'} • {player.nationality}
                                        </div>
                                        <h3 className="font-extrabold font-mono text-lg text-white mt-0.5">
                                            {player.name}
                                        </h3>
                                        <div className="flex items-center space-x-2 text-xs font-mono text-zinc-400 mt-1">
                                            <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300 text-[10px]">
                                                {player.role}
                                            </span>
                                            <span>{player.batting_style}</span>
                                        </div>
                                    </div>

                                    {/* Cricket Stats Grid */}
                                    <div className="grid grid-cols-4 gap-1.5 py-2.5 px-3 rounded-lg bg-zinc-900/50 border border-zinc-850 text-center text-xs font-mono">
                                        <div>
                                            <div className="text-[9px] uppercase text-zinc-500">Mat</div>
                                            <div className="font-bold text-white">{player.matches_played}</div>
                                        </div>
                                        <div>
                                            <div className="text-[9px] uppercase text-zinc-500">Runs</div>
                                            <div className="font-bold text-white">{player.runs}</div>
                                        </div>
                                        <div>
                                            <div className="text-[9px] uppercase text-zinc-500">SR</div>
                                            <div className="font-bold text-emerald-400">{player.strike_rate}</div>
                                        </div>
                                        <div>
                                            <div className="text-[9px] uppercase text-zinc-500">Wkts</div>
                                            <div className="font-bold text-white">{player.wickets}</div>
                                        </div>
                                    </div>

                                    {/* Sold Info Bar */}
                                    {isSold && player.sold_to_team && (
                                        <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-between text-xs font-mono">
                                            <div className="flex items-center space-x-2">
                                                <span 
                                                    className="w-2.5 h-2.5 rounded-full" 
                                                    style={{ backgroundColor: player.sold_to_team.color }} 
                                                />
                                                <span className="font-bold text-white">
                                                    {player.sold_to_team.name}
                                                </span>
                                            </div>
                                            <span className="font-extrabold text-emerald-400 text-sm">
                                                {player.sold_price} TK
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Admin Action: Bring to Stage */}
                                {auth_user?.role === 'ADMIN' && (player.status === 'UPCOMING' || player.status === 'UNSOLD') && (
                                    <div className="pt-4 mt-4 border-t border-zinc-850">
                                        <button
                                            onClick={() => handleBringToStage(player.id)}
                                            className="w-full py-2 px-3 rounded-lg bg-zinc-900 hover:bg-white text-zinc-300 hover:text-black border border-zinc-800 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-colors"
                                        >
                                            <Gavel className="w-3.5 h-3.5" />
                                            <span>Bring to Stage</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </main>
        </div>
    );
}

