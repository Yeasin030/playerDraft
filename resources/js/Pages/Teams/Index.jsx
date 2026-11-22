import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
import { Shield, Users, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function TeamsIndex({ teams, categories }) {
    return (
        <div className="min-h-screen bg-black text-zinc-100 flex flex-col font-sans selection:bg-zinc-800">
            <Head title="Team Squads & Rosters - PlayerDraft" />
            <Navbar />

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
                    <div>
                        <div className="flex items-center space-x-2 text-xs font-mono text-zinc-500 uppercase tracking-widest mb-1">
                            <Shield className="w-3.5 h-3.5 text-zinc-400" />
                            <span>Franchise Rosters</span>
                        </div>
                        <h1 className="text-3xl font-extrabold font-mono text-white tracking-tight">
                            Team Squads & Category Draft Status
                        </h1>
                        <p className="text-sm text-zinc-400 font-mono mt-1">
                            Every team must draft strictly 9 players (1 player from each Category A to I). Total budget: 5,000 TK.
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

                {/* Teams Grid (6 Teams) */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {teams.map((team) => {
                        const playersByCategory = {};
                        team.players?.forEach((p) => {
                            if (p.category) {
                                playersByCategory[p.category.code] = p;
                            }
                        });

                        return (
                            <div 
                                key={team.id}
                                className="bg-zinc-950 rounded-xl border border-zinc-800 overflow-hidden shadow-2xl flex flex-col"
                            >
                                {/* Team Header Bar */}
                                <div className="p-5 border-b border-zinc-850 bg-zinc-900/40 flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                        <span 
                                            className="w-3.5 h-10 rounded-full flex-shrink-0"
                                            style={{ backgroundColor: team.color }}
                                        />
                                        <div>
                                            <h2 className="font-extrabold font-mono text-lg text-white">
                                                {team.name}
                                            </h2>
                                            <div className="text-[11px] font-mono text-zinc-400">
                                                Manager: {team.manager?.name || 'Unassigned'} • Code: {team.short_code}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right font-mono">
                                        <span className="text-[10px] uppercase text-zinc-500 block">Remaining</span>
                                        <span className="text-base font-bold text-emerald-400">
                                            {team.remaining_budget} TK
                                        </span>
                                    </div>
                                </div>

                                {/* Budget & Squad Progress Bar */}
                                <div className="px-5 py-3 bg-zinc-900/20 border-b border-zinc-850/80 flex items-center justify-between text-xs font-mono">
                                    <span className="text-zinc-400">
                                        Spent: <strong className="text-white">{team.spent_budget} TK</strong> / 5,000 TK
                                    </span>
                                    <span className="text-zinc-400">
                                        Squad: <strong className="text-white">{team.players?.length || 0}/9</strong>
                                    </span>
                                </div>

                                {/* 9 Category Slots (A to I) */}
                                <div className="p-5 flex-1 space-y-2.5">
                                    {categories.map((cat) => {
                                        const player = playersByCategory[cat.code];
                                        return (
                                            <div
                                                key={cat.id}
                                                className={`p-2.5 rounded-lg border text-xs font-mono flex items-center justify-between transition-colors ${
                                                    player
                                                        ? 'bg-zinc-900/80 border-emerald-500/30'
                                                        : 'bg-zinc-950 border-zinc-850/80 text-zinc-600'
                                                }`}
                                            >
                                                <div className="flex items-center space-x-2.5">
                                                    <span className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold font-mono ${
                                                        player 
                                                            ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-300' 
                                                            : 'bg-zinc-900 border border-zinc-800 text-zinc-500'
                                                    }`}>
                                                        {cat.code}
                                                    </span>

                                                    {player ? (
                                                        <div>
                                                            <div className="font-bold text-white flex items-center space-x-1.5">
                                                                <span>{player.name}</span>
                                                                <span className="text-[10px] text-zinc-400 font-normal">
                                                                    ({player.role})
                                                                </span>
                                                            </div>
                                                            <div className="text-[10px] text-zinc-500">
                                                                Jersey #{player.jersey_number || '00'}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-zinc-500 italic">
                                                            Empty slot (Reserve: {cat.base_price} TK)
                                                        </span>
                                                    )}
                                                </div>

                                                {player ? (
                                                    <span className="font-bold font-mono text-emerald-400">
                                                        {player.sold_price} TK
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] font-mono text-zinc-600 uppercase">
                                                        Awaiting
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </main>
        </div>
    );
}

