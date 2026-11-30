'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
    Shield,
    Users,
    CheckCircle2,
    AlertCircle,
    ArrowLeft,
    PlusCircle,
    Pencil,
    Trash2,
    X,
    Sparkles,
    Image as ImageIcon,
    Link as LinkIcon
} from 'lucide-react';

const PRESET_COLORS = [
    '#3b82f6', // Electric Blue
    '#ef4444', // Crimson Red
    '#10b981', // Emerald Green
    '#f59e0b', // Amber Gold
    '#8b5cf6', // Regal Purple
    '#ec4899', // Hot Pink
    '#06b6d4', // Cyan
    '#f97316', // Orange
    '#14b8a6', // Teal
];

const PRESET_LOGOS = [
    { label: 'Dhaka', code: 'DD', url: '/storage/team-logos/dd.svg' },
    { label: 'Chittagong', code: 'CV', url: '/storage/team-logos/cv.svg' },
    { label: 'Sylhet', code: 'SS', url: '/storage/team-logos/ss.svg' },
    { label: 'Khulna', code: 'KT', url: '/storage/team-logos/kt.svg' },
    { label: 'Rajshahi', code: 'RR', url: '/storage/team-logos/rr.svg' },
    { label: 'Barisal', code: 'BB', url: '/storage/team-logos/bb.svg' },
];

export default function TeamsPage() {
    const [teams, setTeams] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [currentUser, setCurrentUser] = useState<any>(null);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingTeam, setEditingTeam] = useState<any>(null);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState<any>({});

    const [formData, setFormData] = useState({
        name: '',
        short_code: '',
        color: '#3b82f6',
        logo_url: '',
        total_budget: 5000,
        manager_name: '',
        manager_email: '',
        manager_password: '',
    });

    const fetchTeams = async () => {
        try {
            const res = await fetch('/api/teams', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data.teams) setTeams(data.teams);
                if (data.categories) setCategories(data.categories);
            }
        } catch (e) {}
    };

    useEffect(() => {
        fetchTeams();
        fetch('/api/auth/me')
            .then((r) => r.json())
            .then((d) => {
                if (d.user) setCurrentUser(d.user);
            })
            .catch(() => {});

        const interval = setInterval(fetchTeams, 2000);
        return () => clearInterval(interval);
    }, []);

    const handleOpenAdd = () => {
        setEditingTeam(null);
        setFormErrors({});
        setFormData({
            name: '',
            short_code: '',
            color: '#3b82f6',
            logo_url: '',
            total_budget: 5000,
            manager_name: '',
            manager_email: '',
            manager_password: '',
        });
        setModalOpen(true);
    };

    const handleOpenEdit = (team: any) => {
        setEditingTeam(team);
        setFormErrors({});
        setFormData({
            name: team.name || '',
            short_code: team.short_code || '',
            color: team.color || '#3b82f6',
            logo_url: team.logo || '',
            total_budget: team.total_budget || 5000,
            manager_name: team.manager?.name || '',
            manager_email: team.manager?.email || '',
            manager_password: '',
        });
        setModalOpen(true);
    };

    const handleDeleteTeam = async (team: any) => {
        if ((team.players?.length || 0) > 0) {
            alert(`Cannot delete '${team.name}' because it already drafted ${team.players.length} player(s). Reset auction first.`);
            return;
        }

        if (!confirm(`Are you sure you want to delete '${team.name}' and its manager account?`)) return;

        try {
            const res = await fetch(`/api/teams/${team.id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                fetchTeams();
            } else {
                alert(data.message || 'Failed to delete team');
            }
        } catch (e: any) {
            alert(e.message);
        }
    };

    const handleSubmitTeam = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setFormErrors({});

        try {
            const url = editingTeam ? `/api/teams/${editingTeam.id}` : '/api/teams';
            const method = editingTeam ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();
            if (data.success) {
                setModalOpen(false);
                setEditingTeam(null);
                fetchTeams();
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

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8 relative z-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-blue-900/60">
                    <div>
                        <div className="flex items-center space-x-2 text-xs font-mono text-sky-400 uppercase tracking-widest mb-1 font-bold">
                            <Shield className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Franchise Rosters & Teams</span>
                        </div>
                        <h1 className="text-3xl font-extrabold font-mono text-white tracking-tight">
                            Team Squads & Franchise Management ({teams.length} Teams)
                        </h1>
                        <p className="text-sm text-sky-300/70 font-mono mt-1">
                            Every team must draft strictly 9 players (1 player from each Category A to I). Total budget: 5,000 TK.
                        </p>
                    </div>

                    <div className="flex items-center space-x-3">
                        {currentUser?.is_admin && (
                            <button
                                onClick={handleOpenAdd}
                                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center space-x-2 transition-all shadow-lg shadow-blue-950"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Add New Team</span>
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

                {/* Teams Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {teams.map((team) => {
                        const playersByCategory: Record<string, any> = {};
                        team.players?.forEach((p: any) => {
                            if (p.category) {
                                playersByCategory[p.category.code] = p;
                            }
                        });

                        return (
                            <div
                                key={team.id}
                                className="bg-[#061129] rounded-2xl border border-blue-900/50 hover:border-cyan-500/40 overflow-hidden shadow-2xl flex flex-col justify-between transition-colors"
                            >
                                <div>
                                    <div className="p-5 border-b border-blue-900/50 bg-[#08183a]/70 flex items-center justify-between">
                                        <div className="flex items-center space-x-3.5">
                                            {team.logo ? (
                                                <img
                                                    src={team.logo}
                                                    alt={team.name}
                                                    className="w-12 h-12 rounded-xl object-contain bg-[#040e24] border border-blue-800/60 p-1 shadow-md flex-shrink-0"
                                                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/team-placeholder.svg'; }}
                                                />
                                            ) : (
                                                <div
                                                    className="w-12 h-12 rounded-xl flex items-center justify-center font-black font-mono text-sm text-white shadow-md flex-shrink-0 border border-white/20"
                                                    style={{ backgroundColor: team.color }}
                                                >
                                                    {team.short_code}
                                                </div>
                                            )}
                                            <div>
                                                <div className="flex items-center space-x-2">
                                                    <h2 className="font-extrabold font-mono text-lg text-white">{team.name}</h2>
                                                    <span
                                                        className="w-2.5 h-2.5 rounded-full inline-block flex-shrink-0"
                                                        style={{ backgroundColor: team.color }}
                                                        title={`Team Color: ${team.color}`}
                                                    />
                                                </div>
                                                <div className="text-[11px] font-mono text-sky-300/70">
                                                    Manager: {team.manager?.name || 'Unassigned'} • Code: {team.short_code}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-3">
                                            <div className="text-right font-mono">
                                                <span className="text-[10px] uppercase text-sky-400 block font-bold">Remaining</span>
                                                <span className="text-base font-bold text-cyan-300">{team.remaining_budget} TK</span>
                                            </div>

                                            {currentUser?.is_admin && (
                                                <div className="flex items-center space-x-1 pl-2 border-l border-blue-900/60">
                                                    <button
                                                        onClick={() => handleOpenEdit(team)}
                                                        className="p-1.5 rounded hover:bg-blue-900/60 text-slate-400 hover:text-white transition-colors"
                                                        title="Edit Team"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteTeam(team)}
                                                        className="p-1.5 rounded hover:bg-rose-950/60 text-slate-500 hover:text-rose-400 transition-colors"
                                                        title="Delete Team"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Budget & Squad Progress Bar */}
                                    <div className="px-5 py-3 bg-[#071330]/40 border-b border-blue-900/40 flex items-center justify-between text-xs font-mono">
                                        <span className="text-slate-300">
                                            Spent: <strong className="text-white">{team.spent_budget} TK</strong> / {team.total_budget} TK
                                        </span>
                                        <span className="text-slate-300">
                                            Squad: <strong className="text-white">{team.players?.length || 0}/9</strong>
                                        </span>
                                    </div>

                                    {/* 9 Categories Roster Checklist */}
                                    <div className="p-5 space-y-2">
                                        <div className="text-[11px] font-mono uppercase tracking-wider text-sky-400 font-bold mb-2">
                                            Acquired Squad Roster (Category-Wise)
                                        </div>
                                        <div className="space-y-1.5">
                                            {categories.map((cat) => {
                                                const drafted = playersByCategory[cat.code];
                                                return (
                                                    <div
                                                        key={cat.id}
                                                        className={`p-2 rounded-lg border text-xs font-mono flex items-center justify-between transition-colors ${
                                                            drafted
                                                                ? 'bg-blue-950/60 border-blue-700/60 text-white'
                                                                : 'bg-[#040e24]/60 border-blue-950 text-slate-600'
                                                        }`}
                                                    >
                                                        <div className="flex items-center space-x-2 min-w-0">
                                                            {drafted ? (
                                                                <img
                                                                    src={drafted.image_url || '/player-placeholder.svg'}
                                                                    alt={drafted.name}
                                                                    className="w-7 h-7 rounded-md object-cover object-top bg-[#030717] border border-emerald-500/60 flex-shrink-0"
                                                                    onError={(e) => {
                                                                        (e.target as HTMLImageElement).src = '/player-placeholder.svg';
                                                                    }}
                                                                />
                                                            ) : (
                                                                <div className="w-7 h-7 rounded-md bg-[#020717] border border-blue-950 flex items-center justify-center flex-shrink-0 opacity-50">
                                                                    <Users className="w-3.5 h-3.5 text-slate-600" />
                                                                </div>
                                                            )}
                                                            <span
                                                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex-shrink-0 ${
                                                                    drafted
                                                                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-600'
                                                                        : 'bg-[#020717] text-slate-600 border border-blue-950'
                                                                }`}
                                                            >
                                                                Cat {cat.code}
                                                            </span>
                                                            <span className={`truncate ${drafted ? 'font-bold text-sky-200' : 'italic text-slate-600'}`}>
                                                                {drafted ? drafted.name : 'Slot Open'}
                                                            </span>
                                                        </div>

                                                        <div>
                                                            {drafted ? (
                                                                <span className="font-extrabold text-cyan-300 text-xs">
                                                                    ৳ {drafted.sold_price || '—'} TK
                                                                </span>
                                                            ) : (
                                                                <span className="text-[10px] text-slate-600">
                                                                    Base: {cat.base_price} TK
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4 bg-[#050e24] border-t border-blue-900/40 text-[11px] font-mono text-sky-400/80 flex items-center justify-between">
                                    <span>Remaining Purse</span>
                                    <span className="text-white font-extrabold">{team.remaining_budget} TK</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </main>

            {/* Add / Edit Team Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-[#061129] border border-blue-900/60 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl overflow-y-auto max-h-[90vh]">
                        <div className="flex items-center justify-between pb-3 border-b border-blue-900/60">
                            <h3 className="text-lg font-bold font-mono text-white">
                                {editingTeam ? `Edit Team: ${editingTeam.name}` : 'Add New Franchise Team'}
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

                        <form onSubmit={handleSubmitTeam} className="space-y-4 text-xs font-mono">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Team Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="e.g. Dhaka Dynamites"
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sky-300 mb-1 font-bold">Short Code (Max 5 chars) *</label>
                                    <input
                                        type="text"
                                        required
                                        maxLength={5}
                                        value={formData.short_code}
                                        onChange={(e) => setFormData({ ...formData, short_code: e.target.value.toUpperCase() })}
                                        placeholder="DD"
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                            </div>

                            {/* Preset Color Selection */}
                            <div>
                                <label className="block text-sky-300 mb-1 font-bold">Franchise Color</label>
                                <div className="flex items-center space-x-2">
                                    {PRESET_COLORS.map((color) => (
                                        <button
                                            type="button"
                                            key={color}
                                            onClick={() => setFormData({ ...formData, color })}
                                            className={`w-7 h-7 rounded-full border-2 transition-transform ${
                                                formData.color === color ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'
                                            }`}
                                            style={{ backgroundColor: color }}
                                        />
                                    ))}
                                    <input
                                        type="color"
                                        value={formData.color}
                                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                        className="w-8 h-8 rounded cursor-pointer bg-transparent border-0"
                                    />
                                </div>
                            </div>

                            {/* Preset Logo Selection */}
                            <div>
                                <label className="block text-sky-300 mb-1 font-bold">Choose Preset Logo or Custom URL</label>
                                <div className="grid grid-cols-6 gap-2 mb-2">
                                    {PRESET_LOGOS.map((pl) => (
                                        <button
                                            type="button"
                                            key={pl.code}
                                            onClick={() => setFormData({ ...formData, logo_url: pl.url })}
                                            className={`p-1 rounded-lg border text-center transition-all ${
                                                formData.logo_url === pl.url
                                                    ? 'bg-blue-900/80 border-cyan-400 ring-1 ring-cyan-400'
                                                    : 'bg-[#08183a] border-blue-900/60 hover:border-blue-700'
                                            }`}
                                        >
                                            <img src={pl.url} alt={pl.label} className="w-8 h-8 mx-auto object-contain" />
                                            <span className="text-[9px] text-sky-300 block mt-1">{pl.code}</span>
                                        </button>
                                    ))}
                                </div>
                                <input
                                    type="text"
                                    value={formData.logo_url}
                                    onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
                                    placeholder="Or paste external Logo Image URL"
                                    className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                />
                            </div>

                            <div>
                                <label className="block text-sky-300 mb-1 font-bold">Total Budget (TK) *</label>
                                <input
                                    type="number"
                                    required
                                    min={1000}
                                    max={50000}
                                    value={formData.total_budget}
                                    onChange={(e) => setFormData({ ...formData, total_budget: Number(e.target.value) })}
                                    className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                />
                            </div>

                            {/* Manager Account Section */}
                            <div className="pt-3 border-t border-blue-900/60 space-y-3">
                                <div className="text-sky-400 font-bold">Dedicated Manager Account</div>
                                <div>
                                    <label className="block text-sky-300 mb-1">Manager Full Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.manager_name}
                                        onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                                        placeholder="e.g. John Doe"
                                        className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sky-300 mb-1">Manager Email *</label>
                                        <input
                                            type="email"
                                            required
                                            value={formData.manager_email}
                                            onChange={(e) => setFormData({ ...formData, manager_email: e.target.value })}
                                            placeholder="manager@team.com"
                                            className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sky-300 mb-1">Password {editingTeam ? '(Leave blank to keep)' : '*'}</label>
                                        <input
                                            type="password"
                                            required={!editingTeam}
                                            value={formData.manager_password}
                                            onChange={(e) => setFormData({ ...formData, manager_password: e.target.value })}
                                            placeholder="••••••••"
                                            className="w-full px-3 py-2 rounded-lg bg-[#08183a] border border-blue-900 text-white focus:outline-none focus:border-cyan-400"
                                        />
                                    </div>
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
                                    {submitting ? 'Saving...' : editingTeam ? 'Update Team' : 'Create Team'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
