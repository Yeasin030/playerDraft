import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import Navbar from '@/Components/Navbar';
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
    Sparkles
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

export default function TeamsIndex({ teams, categories, auth_user }) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTeam, setEditingTeam] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    const [formData, setFormData] = useState({
        name: '',
        short_code: '',
        color: '#3b82f6',
        total_budget: 5000,
        manager_name: '',
        manager_email: '',
        manager_password: '',
    });

    const handleOpenAdd = () => {
        setEditingTeam(null);
        setFormErrors({});
        setFormData({
            name: '',
            short_code: '',
            color: '#3b82f6',
            total_budget: 5000,
            manager_name: '',
            manager_email: '',
            manager_password: '',
        });
        setModalOpen(true);
    };

    const handleOpenEdit = (team) => {
        setEditingTeam(team);
        setFormErrors({});
        setFormData({
            name: team.name || '',
            short_code: team.short_code || '',
            color: team.color || '#3b82f6',
            total_budget: team.total_budget || 5000,
            manager_name: team.manager?.name || '',
            manager_email: team.manager?.email || '',
            manager_password: '',
        });
        setModalOpen(true);
    };

    const handleDeleteTeam = (team) => {
        if ((team.players?.length || 0) > 0) {
            alert(`Cannot delete '${team.name}' because it already drafted ${team.players.length} player(s). Reset auction first.`);
            return;
        }

        if (!confirm(`Are you sure you want to delete '${team.name}' and its manager account?`)) return;

        router.delete(route('teams.destroy', team.id), {
            preserveScroll: true,
        });
    };

    const handleSubmitTeam = (e) => {
        e.preventDefault();
        setSubmitting(true);
        setFormErrors({});

        if (editingTeam) {
            router.put(route('teams.update', editingTeam.id), formData, {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    setModalOpen(false);
                    setEditingTeam(null);
                },
                onError: (errs) => {
                    setSubmitting(false);
                    setFormErrors(errs);
                },
            });
        } else {
            router.post(route('teams.store'), formData, {
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    setModalOpen(false);
                },
                onError: (errs) => {
                    setSubmitting(false);
                    setFormErrors(errs);
                },
            });
        }
    };

    return (
        <div className="min-h-screen bg-black text-zinc-100 flex flex-col font-sans selection:bg-zinc-800">
            <Head title="Team Squads & Franchise Management - PlayerDraft" />
            <Navbar />

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
                    <div>
                        <div className="flex items-center space-x-2 text-xs font-mono text-zinc-500 uppercase tracking-widest mb-1">
                            <Shield className="w-3.5 h-3.5 text-zinc-400" />
                            <span>Franchise Rosters & Teams</span>
                        </div>
                        <h1 className="text-3xl font-extrabold font-mono text-white tracking-tight">
                            Team Squads & Franchise Management ({teams.length} Teams)
                        </h1>
                        <p className="text-sm text-zinc-400 font-mono mt-1">
                            Every team must draft strictly 9 players (1 player from each Category A to I). Total budget: 5,000 TK.
                        </p>
                    </div>

                    <div className="flex items-center space-x-3">
                        {auth_user?.role === 'ADMIN' && (
                            <button
                                onClick={handleOpenAdd}
                                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-mono font-bold text-xs uppercase tracking-wider flex items-center space-x-2 transition-all shadow-lg shadow-emerald-950"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Add New Team</span>
                            </button>
                        )}

                        <Link
                            href="/"
                            className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-mono text-zinc-300 hover:text-white flex items-center space-x-2 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Return to Live Stage</span>
                        </Link>
                    </div>
                </div>

                {/* Teams Grid (6+ Teams) */}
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
                                className="bg-zinc-950 rounded-xl border border-zinc-800 overflow-hidden shadow-2xl flex flex-col justify-between"
                            >
                                <div>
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

                                        <div className="flex items-center space-x-3">
                                            <div className="text-right font-mono">
                                                <span className="text-[10px] uppercase text-zinc-500 block">Remaining</span>
                                                <span className="text-base font-bold text-emerald-400">
                                                    {team.remaining_budget} TK
                                                </span>
                                            </div>

                                            {/* Admin Team Controls (Edit / Delete) */}
                                            {auth_user?.role === 'ADMIN' && (
                                                <div className="flex items-center space-x-1 pl-2 border-l border-zinc-800">
                                                    <button
                                                        onClick={() => handleOpenEdit(team)}
                                                        className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                                                        title="Edit Team"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteTeam(team)}
                                                        className="p-1.5 rounded hover:bg-rose-950/60 text-zinc-500 hover:text-rose-400 transition-colors"
                                                        title="Delete Team"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Budget & Squad Progress Bar */}
                                    <div className="px-5 py-3 bg-zinc-900/20 border-b border-zinc-850/80 flex items-center justify-between text-xs font-mono">
                                        <span className="text-zinc-400">
                                            Spent: <strong className="text-white">{team.spent_budget} TK</strong> / {team.total_budget} TK
                                        </span>
                                        <span className="text-zinc-400">
                                            Squad: <strong className="text-white">{team.players?.length || 0}/9</strong>
                                        </span>
                                    </div>

                                    {/* 9 Category Slots (A to I) */}
                                    <div className="p-5 space-y-2.5">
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
                            </div>
                        );
                    })}
                </div>
            </main>

            {/* ADD OR EDIT TEAM MODAL */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                            <div>
                                <h3 className="text-xl font-bold font-mono text-white flex items-center space-x-2">
                                    {editingTeam ? (
                                        <>
                                            <Pencil className="w-5 h-5 text-amber-400" />
                                            <span>Edit Franchise: {editingTeam.name}</span>
                                        </>
                                    ) : (
                                        <>
                                            <PlusCircle className="w-5 h-5 text-emerald-400" />
                                            <span>Add New Team Franchise</span>
                                        </>
                                    )}
                                </h3>
                                <p className="text-xs font-mono text-zinc-400 mt-0.5">
                                    {editingTeam ? 'Update team identity, budget, or manager account.' : 'Create a new team franchise and manager credentials.'}
                                </p>
                            </div>
                            <button
                                onClick={() => setModalOpen(false)}
                                className="p-1 rounded-lg text-zinc-500 hover:text-white hover:bg-zinc-900 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitTeam} className="space-y-4">
                            {/* Team Name & Short Code */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                        Team Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Comilla Victorians"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0"
                                    />
                                    {formErrors.name && (
                                        <span className="text-xs text-rose-400 mt-1 block">{formErrors.name}</span>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                        Code *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        maxLength="6"
                                        placeholder="e.g. CV"
                                        value={formData.short_code}
                                        onChange={(e) => setFormData({ ...formData, short_code: e.target.value.toUpperCase() })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white uppercase text-center focus:border-white focus:ring-0"
                                    />
                                    {formErrors.short_code && (
                                        <span className="text-xs text-rose-400 mt-1 block">{formErrors.short_code}</span>
                                    )}
                                </div>
                            </div>

                            {/* Color Selection */}
                            <div>
                                <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                    Team Accent Color *
                                </label>
                                <div className="flex items-center space-x-3">
                                    <input
                                        type="color"
                                        value={formData.color}
                                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                        className="w-10 h-10 rounded cursor-pointer border border-zinc-700 bg-zinc-900"
                                    />
                                    <input
                                        type="text"
                                        value={formData.color}
                                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                        className="w-28 bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs font-mono text-white font-bold"
                                    />
                                    {/* Swatches */}
                                    <div className="flex items-center space-x-1.5 flex-wrap">
                                        {PRESET_COLORS.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, color: c })}
                                                className="w-5 h-5 rounded-full border border-zinc-700 transition-transform hover:scale-125"
                                                style={{ backgroundColor: c }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Total Budget */}
                            <div>
                                <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                    Total Budget (TK) *
                                </label>
                                <input
                                    type="number"
                                    required
                                    min="1000"
                                    max="50000"
                                    value={formData.total_budget}
                                    onChange={(e) => setFormData({ ...formData, total_budget: e.target.value })}
                                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0"
                                />
                                {formErrors.total_budget && (
                                    <span className="text-xs text-rose-400 mt-1 block">{formErrors.total_budget}</span>
                                )}
                            </div>

                            {/* Manager Account Details */}
                            <div className="pt-3 border-t border-zinc-850 space-y-3">
                                <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 font-bold">
                                    Team Manager Credentials
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1">
                                            Manager Name *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. John Doe"
                                            value={formData.manager_name}
                                            onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white"
                                        />
                                        {formErrors.manager_name && (
                                            <span className="text-xs text-rose-400 mt-1 block">{formErrors.manager_name}</span>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1">
                                            Manager Email *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            placeholder="manager@auction.local"
                                            value={formData.manager_email}
                                            onChange={(e) => setFormData({ ...formData, manager_email: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white"
                                        />
                                        {formErrors.manager_email && (
                                            <span className="text-xs text-rose-400 mt-1 block">{formErrors.manager_email}</span>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1">
                                        Password {editingTeam ? '(Leave blank to keep current)' : '*'}
                                    </label>
                                    <input
                                        type="password"
                                        placeholder={editingTeam ? '••••••••' : 'Default: password'}
                                        value={formData.manager_password}
                                        onChange={(e) => setFormData({ ...formData, manager_password: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white"
                                    />
                                    {formErrors.manager_password && (
                                        <span className="text-xs text-rose-400 mt-1 block">{formErrors.manager_password}</span>
                                    )}
                                </div>
                            </div>

                            {/* Form Actions */}
                            <div className="flex justify-end space-x-3 pt-4 border-t border-zinc-850">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-mono text-xs"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-mono font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50"
                                >
                                    {submitting 
                                        ? 'Saving Franchise...' 
                                        : editingTeam 
                                        ? 'Update Team' 
                                        : 'Create Team Franchise'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
