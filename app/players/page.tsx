'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
    Users,
    Search,
    Filter,
    ArrowLeft,
    Gavel,
    CheckCircle2,
    XCircle,
    Clock,
    PlusCircle,
    Pencil,
    Trash2,
    X,
    Sparkles,
    AlertCircle
} from 'lucide-react';

export default function PlayersPage() {
    const [players, setPlayers] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [currentUser, setCurrentUser] = useState<any>(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [selectedStatus, setSelectedStatus] = useState('ALL');
    const [selectedRole, setSelectedRole] = useState('ALL');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingPlayer, setEditingPlayer] = useState<any>(null);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState<any>({});

    const [formData, setFormData] = useState({
        name: '',
        category_id: 1,
        role: 'All-Rounder',
        image_url: '',
        batting_style: 'Right-hand bat',
        bowling_style: 'Right-arm medium-fast',
        nationality: 'Bangladesh',
        jersey_number: '',
        matches_played: '',
        runs: '',
        batting_average: '',
        strike_rate: '',
        wickets: '',
        economy_rate: '',
    });

    const fetchPlayers = async () => {
        try {
            const res = await fetch('/api/players', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data.players) setPlayers(data.players);
                if (data.categories) setCategories(data.categories);
            }
        } catch (e) {}
    };

    useEffect(() => {
        fetchPlayers();
        fetch('/api/auth/me')
            .then((r) => r.json())
            .then((d) => {
                if (d.user) setCurrentUser(d.user);
            })
            .catch(() => {});

        const interval = setInterval(fetchPlayers, 2000);
        return () => clearInterval(interval);
    }, []);

    const filteredPlayers = players.filter((p) => {
        const matchesSearch =
            p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.role.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'ALL' || p.category?.code === selectedCategory;
        const matchesStatus = selectedStatus === 'ALL' || p.status === selectedStatus;
        const matchesRole = selectedRole === 'ALL' || p.role === selectedRole;
        return matchesSearch && matchesCategory && matchesStatus && matchesRole;
    });

    const handleOpenAdd = () => {
        setEditingPlayer(null);
        setFormErrors({});
        setFormData({
            name: '',
            category_id: categories[0]?.id || 1,
            role: 'All-Rounder',
            image_url: '',
            batting_style: 'Right-hand bat',
            bowling_style: 'Right-arm medium-fast',
            nationality: 'Bangladesh',
            jersey_number: '',
            matches_played: '',
            runs: '',
            batting_average: '',
            strike_rate: '',
            wickets: '',
            economy_rate: '',
        });
        setModalOpen(true);
    };

    const handleOpenEdit = (player: any) => {
        setEditingPlayer(player);
        setFormErrors({});
        setFormData({
            name: player.name || '',
            category_id: player.category_id || categories[0]?.id || 1,
            role: player.role || 'All-Rounder',
            image_url: player.image_url || '',
            batting_style: player.batting_style || 'Right-hand bat',
            bowling_style: player.bowling_style || '',
            nationality: player.nationality || 'Bangladesh',
            jersey_number: player.jersey_number ?? '',
            matches_played: player.matches_played ?? '',
            runs: player.runs ?? '',
            batting_average: player.batting_average ?? '',
            strike_rate: player.strike_rate ?? '',
            wickets: player.wickets ?? '',
            economy_rate: player.economy_rate ?? '',
        });
        setModalOpen(true);
    };

    const handleBringToStage = async (playerId: number) => {
        try {
            const res = await fetch('/api/auction/stage', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ player_id: playerId }),
            });
            const data = await res.json();
            if (data.success) {
                window.location.href = '/';
            } else {
                alert(data.message || 'Action failed');
            }
        } catch (e: any) {
            alert(e.message);
        }
    };

    const handleDeletePlayer = async (playerId: number, name: string) => {
        if (!confirm(`Are you sure you want to remove "${name}" from the draft?`)) return;

        try {
            const res = await fetch(`/api/players/${playerId}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                fetchPlayers();
            } else {
                alert(data.message || 'Failed to delete');
            }
        } catch (e: any) {
            alert(e.message);
        }
    };

    const handleSubmitPlayer = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setFormErrors({});

        try {
            const url = editingPlayer ? `/api/players/${editingPlayer.id}` : '/api/players';
            const method = editingPlayer ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();
            if (data.success) {
                setModalOpen(false);
                setEditingPlayer(null);
                fetchPlayers();
            } else {
                setFormErrors({ general: data.message });
            }
        } catch (err: any) {
            setFormErrors({ general: err.message });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#030717] text-slate-100 flex flex-col font-sans selection:bg-blue-600 relative">
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(14,165,233,0.12),transparent)] pointer-events-none z-0" />
            <Navbar currentUser={currentUser} />

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 relative z-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-blue-900/60">
                    <div>
                        <div className="flex items-center space-x-2 text-xs font-mono text-sky-400 uppercase tracking-widest mb-1 font-bold">
                            <Users className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Player Catalog & Draft Pool</span>
                        </div>
                        <h1 className="text-3xl font-extrabold font-mono text-white tracking-tight">
                            Player Catalog ({filteredPlayers.length} of {players.length} Players)
                        </h1>
                        <p className="text-sm text-sky-300/70 font-mono mt-1">
                            Browse all registered players across Categories A through I with full career statistics.
                        </p>
                    </div>

                    <div className="flex items-center space-x-3">
                        {currentUser?.is_admin && (
                            <button
                                onClick={handleOpenAdd}
                                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center space-x-2 transition-all shadow-lg shadow-blue-950"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Add New Player</span>
                            </button>
                        )}

                        <Link
                            href="/"
                            className="px-4 py-2 rounded-xl bg-[#071330] hover:bg-blue-900/80 border border-blue-900/60 text-xs font-mono text-slate-300 hover:text-white flex items-center space-x-2 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4 text-cyan-400" />
                            <span>Return to Live Stage</span>
                        </Link>
                    </div>
                </div>

                {/* Filter Toolbar */}
                <div className="bg-[#061129] p-4 rounded-2xl border border-blue-900/50 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="relative w-full md:w-72">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sky-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search by player name or role..."
                            className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#08183a] border border-blue-900 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="px-3 py-2 rounded-xl bg-[#08183a] border border-blue-900 text-xs font-mono text-sky-200 focus:outline-none focus:border-cyan-400"
                        >
                            <option value="ALL">All Categories (A-I)</option>
                            {categories.map((c) => (
                                <option key={c.id} value={c.code}>
                                    Cat {c.code} ({c.base_price} TK)
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedRole}
                            onChange={(e) => setSelectedRole(e.target.value)}
                            className="px-3 py-2 rounded-xl bg-[#08183a] border border-blue-900 text-xs font-mono text-sky-200 focus:outline-none focus:border-cyan-400"
                        >
                            <option value="ALL">All Roles</option>
                            <option value="Batsman">Batsman</option>
                            <option value="Bowler">Bowler</option>
                            <option value="All-Rounder">All-Rounder</option>
                            <option value="Wicket-Keeper">Wicket-Keeper</option>
                        </select>

                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="px-3 py-2 rounded-xl bg-[#08183a] border border-blue-900 text-xs font-mono text-sky-200 focus:outline-none focus:border-cyan-400"
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="UPCOMING">Upcoming</option>
                            <option value="ON_STAGE">On Stage</option>
                            <option value="SOLD">Sold</option>
                            <option value="UNSOLD">Unsold</option>
                        </select>
                    </div>
                </div>

                {/* Player Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredPlayers.map((player) => {
                        const isSold = player.status === 'SOLD';
                        const isOnStage = player.status === 'ON_STAGE';

                        return (
                            <div
                                key={player.id}
                                className={`bg-[#061129] rounded-2xl border transition-all overflow-hidden flex flex-col justify-between shadow-xl ${
                                    isOnStage
                                        ? 'border-cyan-400 ring-2 ring-cyan-400/40'
                                        : isSold
                                        ? 'border-emerald-600/40'
                                        : 'border-blue-900/50 hover:border-blue-700/60'
                                }`}
                            >
                                <div>
                                    {/* Player Head & Image */}
                                    <div className="p-4 bg-[#08183a]/60 border-b border-blue-900/50 flex items-start space-x-3.5">
                                        {player.image_url ? (
                                            <img
                                                src={player.image_url}
                                                alt={player.name}
                                                className="w-14 h-14 rounded-xl object-cover object-top bg-[#030717] border border-blue-800 flex-shrink-0"
                                                onError={(e) => { (e.target as HTMLImageElement).src = '/player-placeholder.svg'; }}
                                            />
                                        ) : (
                                            <div className="w-14 h-14 rounded-xl bg-blue-950 border border-blue-800 flex items-center justify-center font-mono font-bold text-xs text-sky-300 flex-shrink-0">
                                                #{player.jersey_number || '00'}
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center space-x-1.5 mb-1">
                                                <span className="px-1.5 py-0.5 rounded bg-blue-950 border border-blue-800 text-[10px] font-mono font-bold text-cyan-300">
                                                    Cat {player.category?.code}
                                                </span>
                                                <span
                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                                                        isSold
                                                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                                                            : isOnStage
                                                            ? 'bg-cyan-950 text-cyan-300 border border-cyan-400 animate-pulse'
                                                            : player.status === 'UNSOLD'
                                                            ? 'bg-rose-950 text-rose-300 border border-rose-600'
                                                            : 'bg-[#030717] text-slate-400 border border-blue-950'
                                                    }`}
                                                >
                                                    {player.status}
                                                </span>
                                            </div>
                                            <h3 className="font-extrabold font-mono text-sm text-white truncate">{player.name}</h3>
                                            <div className="text-[10px] font-mono text-sky-300/70 truncate">{player.role}</div>
                                        </div>
                                    </div>

                                    {/* Stats Strip */}
                                    <div className="p-4 space-y-2 text-xs font-mono">
                                        <div className="grid grid-cols-4 gap-1.5 text-center">
                                            <div className="bg-[#08183a] p-1 rounded-lg">
                                                <div className="text-[9px] text-sky-400">Mat</div>
                                                <div className="font-bold text-white">{player.matches_played ?? 0}</div>
                                            </div>
                                            <div className="bg-[#08183a] p-1 rounded-lg">
                                                <div className="text-[9px] text-sky-400">Runs</div>
                                                <div className="font-bold text-white">{player.runs ?? 0}</div>
                                            </div>
                                            <div className="bg-[#08183a] p-1 rounded-lg">
                                                <div className="text-[9px] text-sky-400">SR</div>
                                                <div className="font-bold text-cyan-300">{player.strike_rate ?? 0}</div>
                                            </div>
                                            <div className="bg-[#08183a] p-1 rounded-lg">
                                                <div className="text-[9px] text-sky-400">Wkts</div>
                                                <div className="font-bold text-white">{player.wickets ?? 0}</div>
                                            </div>
                                        </div>

                                        <div className="text-[11px] text-slate-400 pt-1">
                                            <div>Bat: <span className="text-slate-200">{player.batting_style || 'Right-hand'}</span></div>
                                            {player.bowling_style && <div>Bowl: <span className="text-slate-200">{player.bowling_style}</span></div>}
                                        </div>

                                        {isSold && player.sold_to_team && (
                                            <div className="p-2 rounded-lg bg-emerald-950/60 border border-emerald-600/40 text-[11px] flex items-center justify-between">
                                                <span className="text-emerald-300 font-bold truncate max-w-[120px]">
                                                    {player.sold_to_team.name}
                                                </span>
                                                <span className="font-black text-emerald-400">৳ {player.sold_price} TK</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Bottom Action Footer */}
                                <div className="p-3 bg-[#050e24] border-t border-blue-900/40 flex items-center justify-between text-xs font-mono">
                                    <div className="text-[11px] text-sky-300">
                                        Base: <strong className="text-white">{player.category?.base_price} TK</strong>
                                    </div>

                                    <div className="flex items-center space-x-1.5">
                                        {currentUser?.is_admin && !isSold && !isOnStage && (
                                            <button
                                                onClick={() => handleBringToStage(player.id)}
                                                className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-[10px] uppercase shadow-sm"
                                            >
                                                Stage
                                            </button>
                                        )}

                                        {currentUser?.is_admin && (
                                            <>
                                                <button
                                                    onClick={() => handleOpenEdit(player)}
                                                    className="p-1.5 rounded hover:bg-blue-900 text-slate-400 hover:text-white"
                                                    title="Edit"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                {!isSold && (
                                                    <button
                                                        onClick={() => handleDeletePlayer(player.id, player.name)}
                                                        className="p-1.5 rounded hover:bg-rose-950 text-slate-500 hover:text-rose-400"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </main>

            {/* Add / Edit Player Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-[#061129] border border-blue-900/60 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl overflow-y-auto max-h-[90vh]">
                        <div className="flex items-center justify-between pb-3 border-b border-blue-900/60">
                            <h3 className="text-lg font-bold font-mono text-white">
                                {editingPlayer ? `Edit Player: ${editingPlayer.name}` : 'Add New Player'}
                            </h3>
                            <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {formErrors.general && (
                            <div className="p-3 rounded-lg bg-rose-950/80 border border-rose-600 text-rose-300 text-xs font-mono">
                                {formErrors.general}
                            </div>
                        )}

                        <form onSubmit={handleSubmitPlayer} className="space-y-4 text-xs font-mono">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Player Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="e.g. Shakib Al Hasan"
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Category *</label>
                                    <select
                                        value={formData.category_id}
                                        onChange={(e) => setFormData({ ...formData, category_id: Number(e.target.value) })}
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    >
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                Category {c.code} ({c.base_price} TK)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Role *</label>
                                    <select
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    >
                                        <option value="Batsman">Batsman</option>
                                        <option value="Bowler">Bowler</option>
                                        <option value="All-Rounder">All-Rounder</option>
                                        <option value="Wicket-Keeper">Wicket-Keeper</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Jersey #</label>
                                    <input
                                        type="number"
                                        value={formData.jersey_number}
                                        onChange={(e) => setFormData({ ...formData, jersey_number: e.target.value })}
                                        placeholder="75"
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sky-300 mb-1 font-bold">Image URL</label>
                                <input
                                    type="text"
                                    value={formData.image_url}
                                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                                    placeholder="https://..."
                                    className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Batting Style</label>
                                    <input
                                        type="text"
                                        value={formData.batting_style}
                                        onChange={(e) => setFormData({ ...formData, batting_style: e.target.value })}
                                        placeholder="Left-hand bat"
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Bowling Style</label>
                                    <input
                                        type="text"
                                        value={formData.bowling_style}
                                        onChange={(e) => setFormData({ ...formData, bowling_style: e.target.value })}
                                        placeholder="Slow left-arm orthodox"
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                            </div>

                            {/* Stats Inputs */}
                            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-blue-900/60">
                                <div>
                                    <label className="block text-sky-300 mb-1">Matches</label>
                                    <input
                                        type="number"
                                        value={formData.matches_played}
                                        onChange={(e) => setFormData({ ...formData, matches_played: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded bg-[#08183a] border border-blue-900 text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sky-300 mb-1">Runs</label>
                                    <input
                                        type="number"
                                        value={formData.runs}
                                        onChange={(e) => setFormData({ ...formData, runs: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded bg-[#08183a] border border-blue-900 text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sky-300 mb-1">Strike Rate</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        value={formData.strike_rate}
                                        onChange={(e) => setFormData({ ...formData, strike_rate: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded bg-[#08183a] border border-blue-900 text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sky-300 mb-1">Wickets</label>
                                    <input
                                        type="number"
                                        value={formData.wickets}
                                        onChange={(e) => setFormData({ ...formData, wickets: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded bg-[#08183a] border border-blue-900 text-white"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end space-x-3 pt-4 border-t border-blue-900/60">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-xl bg-[#08183a] hover:bg-blue-900 text-sky-300 font-mono text-xs transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-mono font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-blue-950 disabled:opacity-50"
                                >
                                    {submitting ? 'Saving...' : editingPlayer ? 'Update Player' : 'Create Player'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
