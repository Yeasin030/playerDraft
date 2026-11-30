import React, { useState, useEffect } from 'react';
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
    Sparkles,
    Upload,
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

export default function TeamsIndex({ teams: initialTeams, categories: initialCategories, auth_user }) {
    const [teams, setTeams] = useState(initialTeams || []);
    const [categories, setCategories] = useState(initialCategories || []);

    useEffect(() => {
        if (initialTeams) setTeams(initialTeams);
    }, [initialTeams]);

    useEffect(() => {
        if (initialCategories) setCategories(initialCategories);
    }, [initialCategories]);

    // Live Auto-Refresh every 2 seconds without full page reload
    useEffect(() => {
        let active = true;
        const fetchTeams = async () => {
            try {
                const res = await fetch(route('teams.index'), {
                    headers: { 'Accept': 'application/json' },
                    cache: 'no-store'
                });
                if (active && res.ok) {
                    const data = await res.json();
                    if (data.teams) setTeams(data.teams);
                    if (data.categories) setCategories(data.categories);
                }
            } catch (e) { }
        };

        const interval = setInterval(fetchTeams, 2000);
        return () => {
            active = false;
            clearInterval(interval);
        };
    }, []);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingTeam, setEditingTeam] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    const [formData, setFormData] = useState({
        name: '',
        short_code: '',
        color: '#3b82f6',
        logo_url: '',
        logo_file: null,
        logo_preview: '',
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
            logo_url: '',
            logo_file: null,
            logo_preview: '',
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
            logo_url: team.logo || '',
            logo_file: null,
            logo_preview: team.logo || '',
            total_budget: team.total_budget || 5000,
            manager_name: team.manager?.name || '',
            manager_email: team.manager?.email || '',
            manager_password: '',
        });
        setModalOpen(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData((prev) => ({
                ...prev,
                logo_file: file,
                logo_preview: URL.createObjectURL(file),
            }));
        }
    };

    const handleClearLogo = () => {
        setFormData((prev) => ({
            ...prev,
            logo_file: null,
            logo_url: '',
            logo_preview: '',
        }));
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

        const payload = new FormData();
        payload.append('name', formData.name);
        payload.append('short_code', formData.short_code);
        payload.append('color', formData.color);
        payload.append('total_budget', formData.total_budget);
        payload.append('manager_name', formData.manager_name);
        payload.append('manager_email', formData.manager_email);
        if (formData.manager_password) {
            payload.append('manager_password', formData.manager_password);
        }
        if (formData.logo_file) {
            payload.append('logo', formData.logo_file);
        } else if (formData.logo_url) {
            payload.append('logo_url', formData.logo_url);
        } else {
            payload.append('logo_url', '');
        }

        if (editingTeam) {
            payload.append('_method', 'PUT');
            router.post(route('teams.update', editingTeam.id), payload, {
                forceFormData: true,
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
            router.post(route('teams.store'), payload, {
                forceFormData: true,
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
        <div className="min-h-screen bg-[#030717] text-slate-100 flex flex-col font-sans selection:bg-blue-600 relative">
            {/* Subtle background navy ambient glow */}
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(14,165,233,0.12),transparent)] pointer-events-none z-0" />

            <Head title="Team Squads & Franchise Management - Ambagan Premier League" />
            <Navbar />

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
                        {auth_user?.role === 'ADMIN' && (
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
                                className="bg-[#061129] rounded-2xl border border-blue-900/50 hover:border-cyan-500/40 overflow-hidden shadow-2xl flex flex-col justify-between transition-colors"
                            >
                                <div>
                                    {/* Team Header Bar */}
                                    <div className="p-5 border-b border-blue-900/50 bg-[#08183a]/70 flex items-center justify-between">
                                        <div className="flex items-center space-x-3.5">
                                            {team.logo ? (
                                                <img
                                                    src={team.logo}
                                                    alt={team.name}
                                                    className="w-12 h-12 rounded-xl object-contain bg-[#040e24] border border-blue-800/60 p-1 shadow-md flex-shrink-0"
                                                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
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
                                                    <h2 className="font-extrabold font-mono text-lg text-white">
                                                        {team.name}
                                                    </h2>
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
                                                <span className="text-base font-bold text-cyan-300">
                                                    {team.remaining_budget} TK
                                                </span>
                                            </div>

                                            {/* Admin Team Controls (Edit / Delete) */}
                                            {auth_user?.role === 'ADMIN' && (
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

                                    {/* 9 Category Slots (A to I) */}
                                    <div className="p-5 space-y-2.5">
                                        {categories.map((cat) => {
                                            const player = playersByCategory[cat.code];
                                            return (
                                                <div
                                                    key={cat.id}
                                                    className={`p-2.5 rounded-xl border text-xs font-mono flex items-center justify-between transition-colors ${player
                                                        ? 'bg-[#08183a]/70 border-emerald-500/30'
                                                        : 'bg-[#040e24] border-blue-950 text-slate-600'
                                                        }`}
                                                >
                                                    <div className="flex items-center space-x-2.5">
                                                        <span className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold font-mono ${player
                                                            ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-300'
                                                            : 'bg-[#030717] border border-blue-950 text-slate-600'
                                                            }`}>
                                                            {cat.code}
                                                        </span>

                                                        {player ? (
                                                            <div>
                                                                <div className="font-bold text-white flex items-center space-x-1.5">
                                                                    <span>{player.name}</span>
                                                                    <span className="text-[10px] text-sky-300/70 font-normal">
                                                                        ({player.role})
                                                                    </span>
                                                                </div>
                                                                <div className="text-[10px] text-slate-400">
                                                                    Jersey #{player.jersey_number || '00'}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <span className="text-slate-500 italic">
                                                                Empty slot (Reserve: {cat.base_price} TK)
                                                            </span>
                                                        )}
                                                    </div>

                                                    {player ? (
                                                        <span className="font-bold font-mono text-cyan-300">
                                                            {player.sold_price} TK
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] font-mono text-slate-600 uppercase">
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
                    <div className="bg-[#061129] border border-blue-900/80 rounded-2xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-blue-900/60">
                            <div>
                                <h3 className="text-xl font-bold font-mono text-white flex items-center space-x-2">
                                    {editingTeam ? (
                                        <>
                                            <Pencil className="w-5 h-5 text-amber-400" />
                                            <span>Edit Franchise: {editingTeam.name}</span>
                                        </>
                                    ) : (
                                        <>
                                            <PlusCircle className="w-5 h-5 text-cyan-400" />
                                            <span>Add New Team Franchise</span>
                                        </>
                                    )}
                                </h3>
                                <p className="text-xs font-mono text-sky-300/70 mt-0.5">
                                    {editingTeam ? 'Update team identity, budget, or manager account.' : 'Create a new team franchise and manager credentials.'}
                                </p>
                            </div>
                            <button
                                onClick={() => setModalOpen(false)}
                                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-blue-950 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitTeam} className="space-y-4">
                            {/* Team Name & Short Code */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-1.5 font-bold">
                                        Team Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Comilla Victorians"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full bg-[#040e24] border border-blue-900/70 rounded-xl p-2.5 text-xs font-mono text-white focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                                    />
                                    {formErrors.name && (
                                        <span className="text-xs text-rose-400 mt-1 block">{formErrors.name}</span>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-1.5 font-bold">
                                        Code *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        maxLength="6"
                                        placeholder="e.g. CV"
                                        value={formData.short_code}
                                        onChange={(e) => setFormData({ ...formData, short_code: e.target.value.toUpperCase() })}
                                        className="w-full bg-[#040e24] border border-blue-900/70 rounded-xl p-2.5 text-xs font-mono text-white uppercase text-center focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                                    />
                                    {formErrors.short_code && (
                                        <span className="text-xs text-rose-400 mt-1 block">{formErrors.short_code}</span>
                                    )}
                                </div>
                            </div>

                            {/* Color Selection */}
                            <div>
                                <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-1.5 font-bold">
                                    Team Accent Color *
                                </label>
                                <div className="flex items-center space-x-3">
                                    <input
                                        type="color"
                                        value={formData.color}
                                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                        className="w-10 h-10 rounded-lg cursor-pointer border border-blue-800 bg-[#040e24]"
                                    />
                                    <input
                                        type="text"
                                        value={formData.color}
                                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                        className="w-28 bg-[#040e24] border border-blue-900/70 rounded-xl p-2 text-xs font-mono text-white font-bold"
                                    />
                                    {/* Swatches */}
                                    <div className="flex items-center space-x-1.5 flex-wrap">
                                        {PRESET_COLORS.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, color: c })}
                                                className="w-5 h-5 rounded-full border border-blue-800 transition-transform hover:scale-125"
                                                style={{ backgroundColor: c }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Team Logo / Crest Emblem */}
                            <div className="p-3.5 bg-[#08183a]/60 rounded-xl border border-blue-900/60 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-mono uppercase tracking-wider text-slate-300 font-bold flex items-center space-x-1.5">
                                        <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                                        <span>Team Logo / Crest Emblem</span>
                                    </label>
                                    {formData.logo_preview && (
                                        <button
                                            type="button"
                                            onClick={handleClearLogo}
                                            className="text-[11px] font-mono text-rose-400 hover:text-rose-300 transition-colors"
                                        >
                                            Remove Logo
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center space-x-4">
                                    {/* Logo Preview Box */}
                                    <div className="w-16 h-16 rounded-xl border border-blue-800 bg-[#040e24] flex items-center justify-center overflow-hidden flex-shrink-0 p-1 shadow-inner">
                                        {formData.logo_preview ? (
                                            <img
                                                src={formData.logo_preview}
                                                alt="Logo Preview"
                                                className="w-full h-full object-contain"
                                            />
                                        ) : (
                                            <div
                                                className="w-full h-full rounded-lg flex items-center justify-center font-mono font-black text-xs text-white"
                                                style={{ backgroundColor: formData.color }}
                                            >
                                                {formData.short_code || 'TM'}
                                            </div>
                                        )}
                                    </div>

                                    {/* Upload Button & URL Input */}
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center space-x-2">
                                            <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-[#071330] hover:bg-blue-900 text-xs font-mono text-white flex items-center space-x-1.5 border border-blue-800 transition-colors">
                                                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                                                <span>Upload Image (PNG/JPG/SVG)</span>
                                                <input
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif"
                                                    onChange={handleFileChange}
                                                    className="hidden"
                                                />
                                            </label>
                                        </div>

                                        <div className="flex items-center space-x-1.5">
                                            <LinkIcon className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                                            <input
                                                type="text"
                                                placeholder="Or paste image URL (e.g. /storage/... or https://...)"
                                                value={formData.logo_url}
                                                onChange={(e) => setFormData({
                                                    ...formData,
                                                    logo_url: e.target.value,
                                                    logo_file: null,
                                                    logo_preview: e.target.value
                                                })}
                                                className="w-full bg-[#040e24] border border-blue-900/70 rounded-lg px-2.5 py-1 text-[11px] font-mono text-slate-200 placeholder-slate-500 focus:border-cyan-400 focus:ring-0"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Quick Presets */}
                                <div className="pt-2 border-t border-blue-900/60">
                                    <span className="text-[10px] font-mono uppercase text-sky-400 block mb-1.5 font-bold">
                                        Quick Preset Emblems:
                                    </span>
                                    <div className="flex items-center space-x-2">
                                        {PRESET_LOGOS.map((p) => (
                                            <button
                                                key={p.code}
                                                type="button"
                                                onClick={() => setFormData((prev) => ({
                                                    ...prev,
                                                    logo_url: p.url,
                                                    logo_file: null,
                                                    logo_preview: p.url,
                                                }))}
                                                className="w-8 h-8 rounded-lg border border-blue-800 bg-[#040e24] hover:border-cyan-400 p-1 transition-transform hover:scale-110"
                                                title={`Use ${p.label} Badge`}
                                            >
                                                <img src={p.url} alt={p.label} className="w-full h-full object-contain" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Total Budget */}
                            <div>
                                <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-1.5 font-bold">
                                    Total Budget (TK) *
                                </label>
                                <input
                                    type="number"
                                    required
                                    min="1000"
                                    max="50000"
                                    value={formData.total_budget}
                                    onChange={(e) => setFormData({ ...formData, total_budget: e.target.value })}
                                    className="w-full bg-[#040e24] border border-blue-900/70 rounded-xl p-2.5 text-xs font-mono text-white focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400"
                                />
                                {formErrors.total_budget && (
                                    <span className="text-xs text-rose-400 mt-1 block">{formErrors.total_budget}</span>
                                )}
                            </div>

                            {/* Manager Account Details */}
                            <div className="pt-3 border-t border-blue-900/60 space-y-3">
                                <div className="text-xs font-mono uppercase tracking-wider text-sky-400 font-bold">
                                    Team Manager Credentials
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-1 font-bold">
                                            Manager Name *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. John Doe"
                                            value={formData.manager_name}
                                            onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                                            className="w-full bg-[#040e24] border border-blue-900/70 rounded-xl p-2.5 text-xs font-mono text-white"
                                        />
                                        {formErrors.manager_name && (
                                            <span className="text-xs text-rose-400 mt-1 block">{formErrors.manager_name}</span>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-1 font-bold">
                                            Manager Email *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            placeholder="manager@auction.local"
                                            value={formData.manager_email}
                                            onChange={(e) => setFormData({ ...formData, manager_email: e.target.value })}
                                            className="w-full bg-[#040e24] border border-blue-900/70 rounded-xl p-2.5 text-xs font-mono text-white"
                                        />
                                        {formErrors.manager_email && (
                                            <span className="text-xs text-rose-400 mt-1 block">{formErrors.manager_email}</span>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-slate-300 mb-1 font-bold">
                                        Password {editingTeam ? '(Leave blank to keep current)' : '*'}
                                    </label>
                                    <input
                                        type="password"
                                        placeholder={editingTeam ? '••••••••' : 'Default: password'}
                                        value={formData.manager_password}
                                        onChange={(e) => setFormData({ ...formData, manager_password: e.target.value })}
                                        className="w-full bg-[#040e24] border border-blue-900/70 rounded-xl p-2.5 text-xs font-mono text-white"
                                    />
                                    {formErrors.manager_password && (
                                        <span className="text-xs text-rose-400 mt-1 block">{formErrors.manager_password}</span>
                                    )}
                                </div>
                            </div>

                            {/* Form Actions */}
                            <div className="flex justify-end space-x-3 pt-4 border-t border-blue-900/60">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-xl bg-[#071330] hover:bg-blue-900 text-slate-300 font-mono text-xs"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-mono font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-lg shadow-blue-950"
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
