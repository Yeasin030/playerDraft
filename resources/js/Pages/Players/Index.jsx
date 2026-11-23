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
    ChevronRight,
    PlusCircle,
    Pencil,
    Trash2,
    X,
    Sparkles,
    AlertCircle,
    Upload,
    Image as ImageIcon,
    Link as LinkIcon
} from 'lucide-react';

export default function PlayersIndex({ players, categories, auth_user }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('ALL');
    const [selectedStatus, setSelectedStatus] = useState('ALL');
    const [selectedRole, setSelectedRole] = useState('ALL');
    
    // Player Modal State (Add or Edit)
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPlayer, setEditingPlayer] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [formData, setFormData] = useState({
        name: '',
        category_id: categories[0]?.id || '',
        role: 'All-Rounder',
        image_url: '',
        image_file: null,
        image_preview: '',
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

    // Filter players
    const filteredPlayers = players.filter((p) => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.role.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'ALL' || p.category?.code === selectedCategory;
        const matchesStatus = selectedStatus === 'ALL' || p.status === selectedStatus;
        const matchesRole = selectedRole === 'ALL' || p.role === selectedRole;

        return matchesSearch && matchesCategory && matchesStatus && matchesRole;
    });

    // Open Modal for Add
    const handleOpenAdd = () => {
        setEditingPlayer(null);
        setFormErrors({});
        setFormData({
            name: '',
            category_id: categories[0]?.id || '',
            role: 'All-Rounder',
            image_url: '',
            image_file: null,
            image_preview: '',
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

    // Open Modal for Edit
    const handleOpenEdit = (player) => {
        setEditingPlayer(player);
        setFormErrors({});
        setFormData({
            name: player.name || '',
            category_id: player.category_id || categories[0]?.id || '',
            role: player.role || 'All-Rounder',
            image_url: player.image_url || '',
            image_file: null,
            image_preview: player.image_url || '',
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

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setFormData((prev) => ({
                ...prev,
                image_file: file,
                image_preview: URL.createObjectURL(file),
            }));
        }
    };

    const handleClearImage = () => {
        setFormData((prev) => ({
            ...prev,
            image_file: null,
            image_url: '',
            image_preview: '',
        }));
    };

    // Stage Action
    const handleBringToStage = (playerId) => {
        router.post(
            route('auction.stage'),
            { player_id: playerId },
            {
                onSuccess: () => router.visit('/'),
            }
        );
    };

    // Delete Action
    const handleDeletePlayer = (playerId, name) => {
        if (!confirm(`Are you sure you want to remove "${name}" from the draft?`)) return;

        router.delete(route('players.destroy', playerId), {
            preserveScroll: true,
        });
    };

    // Save (Create or Update)
    const handleSubmitPlayer = (e) => {
        e.preventDefault();
        setSubmitting(true);
        setFormErrors({});

        const payload = new FormData();
        payload.append('name', formData.name);
        payload.append('category_id', formData.category_id);
        payload.append('role', formData.role);
        payload.append('batting_style', formData.batting_style || '');
        payload.append('bowling_style', formData.bowling_style || '');
        payload.append('nationality', formData.nationality || 'Bangladesh');
        if (formData.jersey_number !== '') payload.append('jersey_number', formData.jersey_number);
        if (formData.matches_played !== '') payload.append('matches_played', formData.matches_played);
        if (formData.runs !== '') payload.append('runs', formData.runs);
        if (formData.batting_average !== '') payload.append('batting_average', formData.batting_average);
        if (formData.strike_rate !== '') payload.append('strike_rate', formData.strike_rate);
        if (formData.wickets !== '') payload.append('wickets', formData.wickets);
        if (formData.economy_rate !== '') payload.append('economy_rate', formData.economy_rate);

        if (formData.image_file) {
            payload.append('image', formData.image_file);
        } else if (formData.image_url) {
            payload.append('image_url', formData.image_url);
        } else {
            payload.append('image_url', '');
        }

        if (editingPlayer) {
            payload.append('_method', 'PUT');
            router.post(route('players.update', editingPlayer.id), payload, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    setSubmitting(false);
                    setModalOpen(false);
                    setEditingPlayer(null);
                },
                onError: (errs) => {
                    setSubmitting(false);
                    setFormErrors(errs);
                },
            });
        } else {
            router.post(route('players.store'), payload, {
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
        <div className="min-h-screen bg-[#070312] text-slate-100 flex flex-col font-sans selection:bg-purple-600 selection:text-white relative">
            {/* Subtle background purple ambient glow */}
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(147,51,234,0.12),transparent_65%)] pointer-events-none z-0" />

            <Head title="Player Catalog & Management - PlayerDraft" />
            <Navbar />

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 relative z-10">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-purple-900/60">
                    <div>
                        <div className="flex items-center space-x-2 text-xs font-mono text-purple-400 uppercase tracking-widest mb-1 font-bold">
                            <Users className="w-3.5 h-3.5 text-purple-400" />
                            <span>Player Database & Roster</span>
                        </div>
                        <h1 className="text-3xl font-extrabold font-mono text-white tracking-tight">
                            Official Auction Players ({players.length} Total)
                        </h1>
                        <p className="text-sm text-purple-300/70 font-mono mt-1">
                            Organized by Category A to I. Admins can add, edit, delete, or stage players.
                        </p>
                    </div>

                    <div className="flex items-center space-x-3">
                        {auth_user?.role === 'ADMIN' && (
                            <button
                                onClick={handleOpenAdd}
                                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center space-x-2 transition-all shadow-lg shadow-purple-950"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Add New Player</span>
                            </button>
                        )}

                        <Link
                            href="/"
                            className="px-4 py-2 rounded-xl bg-[#160733] hover:bg-purple-900/80 border border-purple-800 text-xs font-mono text-purple-200 hover:text-white flex items-center space-x-2 transition-all shadow-sm"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Return to Live Stage</span>
                        </Link>
                    </div>
                </div>

                {/* Filters Ribbon */}
                <div className="bg-[#0f0622] p-4 rounded-2xl border border-purple-500/25 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
                    {/* Search Input */}
                    <div className="relative w-full md:w-72">
                        <Search className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
                        <input
                            type="text"
                            placeholder="Search player name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-[#160733] border border-purple-800/80 focus:border-purple-400 focus:ring-1 focus:ring-purple-400 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-white placeholder-purple-500"
                        />
                    </div>

                    {/* Filter Selectors */}
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                        {/* Category Filter */}
                        <div className="flex items-center space-x-1.5">
                            <span className="text-[10px] font-mono text-purple-400 uppercase font-bold">Cat:</span>
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="bg-[#160733] border border-purple-800/80 rounded-xl text-xs font-mono text-white py-1.5 px-3 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                            >
                                <option value="ALL">All Categories</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.code} className="bg-[#0f0622]">
                                        Cat {c.code} ({c.base_price} TK)
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Status Filter */}
                        <div className="flex items-center space-x-1.5">
                            <span className="text-[10px] font-mono text-purple-400 uppercase font-bold">Status:</span>
                            <select
                                value={selectedStatus}
                                onChange={(e) => setSelectedStatus(e.target.value)}
                                className="bg-[#160733] border border-purple-800/80 rounded-xl text-xs font-mono text-white py-1.5 px-3 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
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
                            <span className="text-[10px] font-mono text-purple-400 uppercase font-bold">Role:</span>
                            <select
                                value={selectedRole}
                                onChange={(e) => setSelectedRole(e.target.value)}
                                className="bg-[#160733] border border-purple-800/80 rounded-xl text-xs font-mono text-white py-1.5 px-3 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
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
                                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                                    isOnStage
                                        ? 'bg-gradient-to-br from-[#1d0842] to-[#0f0622] border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.35)] ring-2 ring-purple-400/50'
                                        : isSold
                                        ? 'bg-[#0d051c]/70 border-purple-950/60 opacity-90'
                                        : 'bg-[#0f0622] border-purple-500/25 hover:border-purple-500/50 shadow-xl'
                                }`}
                            >
                                <div className="space-y-4">
                                    {/* Top Bar: Category Pill & Admin Action Icons */}
                                    <div className="flex items-center justify-between">
                                        <span className="px-2.5 py-1 rounded-lg bg-purple-950/80 border border-purple-700/60 font-mono text-xs font-bold text-purple-200 uppercase tracking-wider">
                                            CAT {player.category?.code} • {player.category?.base_price} TK
                                        </span>

                                        <div className="flex items-center space-x-2">
                                            <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 ${
                                                isOnStage 
                                                    ? 'bg-purple-900 border border-purple-400 text-fuchsia-300 animate-pulse'
                                                    : isSold 
                                                    ? 'bg-[#160733] border border-purple-800 text-purple-300' 
                                                    : isUnsold 
                                                    ? 'bg-rose-950/60 border border-rose-800/40 text-rose-400' 
                                                    : 'bg-[#160733] text-purple-400/60'
                                            }`}>
                                                {isOnStage && <Flame className="w-3 h-3 text-fuchsia-300" />}
                                                {isSold && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                                                {isUnsold && <XCircle className="w-3 h-3 text-rose-400" />}
                                                <span>{player.status}</span>
                                            </span>

                                            {/* Admin Action Buttons (Edit & Delete) */}
                                            {auth_user?.role === 'ADMIN' && (
                                                <div className="flex items-center space-x-1 pl-1 border-l border-purple-900/60">
                                                    <button
                                                        onClick={() => handleOpenEdit(player)}
                                                        className="p-1.5 rounded-lg hover:bg-purple-900/60 text-purple-400 hover:text-white transition-colors"
                                                        title="Edit Player Details"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    {!isSold && !isOnStage && (
                                                        <button
                                                            onClick={() => handleDeletePlayer(player.id, player.name)}
                                                            className="p-1.5 rounded-lg hover:bg-rose-950/60 text-purple-500 hover:text-rose-400 transition-colors"
                                                            title="Delete Player"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Player Name & Role with Photo */}
                                    <div className="flex items-start space-x-3.5">
                                        {player.image_url ? (
                                            <img 
                                                src={player.image_url} 
                                                alt={player.name} 
                                                className="w-12 h-12 rounded-xl object-cover bg-purple-950 border border-purple-700/60 shadow flex-shrink-0"
                                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                            />
                                        ) : (
                                            <div className="w-12 h-12 rounded-xl bg-[#160733] border border-purple-800 flex items-center justify-center font-mono font-bold text-xs text-purple-400 shadow-inner flex-shrink-0">
                                                {player.name.substring(0, 2).toUpperCase()}
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className="text-[10px] font-mono uppercase tracking-widest text-purple-400 font-bold">
                                                #{player.jersey_number || '00'} • {player.nationality}
                                            </div>
                                            <h3 className="font-extrabold font-mono text-lg text-white mt-0.5 truncate">
                                                {player.name}
                                            </h3>
                                            <div className="flex items-center space-x-2 text-xs font-mono text-purple-300/70 mt-1">
                                                <span className="px-1.5 py-0.5 rounded bg-[#160733] border border-purple-800/80 text-purple-300 text-[10px]">
                                                    {player.role}
                                                </span>
                                                <span className="truncate">{player.batting_style}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Cricket Stats Grid */}
                                    <div className="grid grid-cols-4 gap-1.5 py-2.5 px-3 rounded-xl bg-[#160733]/60 border border-purple-900/40 text-center text-xs font-mono">
                                        <div>
                                            <div className="text-[9px] uppercase text-purple-400 font-bold">Mat</div>
                                            <div className="font-bold text-white">{player.matches_played}</div>
                                        </div>
                                        <div>
                                            <div className="text-[9px] uppercase text-purple-400 font-bold">Runs</div>
                                            <div className="font-bold text-white">{player.runs}</div>
                                        </div>
                                        <div>
                                            <div className="text-[9px] uppercase text-purple-400 font-bold">SR</div>
                                            <div className="font-bold text-fuchsia-300">{player.strike_rate}</div>
                                        </div>
                                        <div>
                                            <div className="text-[9px] uppercase text-purple-400 font-bold">Wkts</div>
                                            <div className="font-bold text-white">{player.wickets}</div>
                                        </div>
                                    </div>

                                    {/* Sold Info Bar */}
                                    {isSold && player.sold_to_team && (
                                        <div className="p-2.5 rounded-xl bg-[#160733] border border-purple-800/60 flex items-center justify-between text-xs font-mono">
                                            <div className="flex items-center space-x-2">
                                                <span 
                                                    className="w-2.5 h-2.5 rounded-full shadow-[0_0_6px_currentColor]" 
                                                    style={{ backgroundColor: player.sold_to_team.color }} 
                                                />
                                                <span className="font-bold text-white">
                                                    {player.sold_to_team.name}
                                                </span>
                                            </div>
                                            <span className="font-extrabold text-fuchsia-300 text-sm">
                                                {player.sold_price} TK
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Admin Action: Bring to Stage */}
                                {auth_user?.role === 'ADMIN' && (player.status === 'UPCOMING' || player.status === 'UNSOLD') && (
                                    <div className="pt-4 mt-4 border-t border-purple-900/60">
                                        <button
                                            onClick={() => handleBringToStage(player.id)}
                                            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition-all shadow-md shadow-purple-950"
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

            {/* ADD OR EDIT PLAYER MODAL */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                    <div className="bg-[#0f0622] border border-purple-500/40 rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-purple-900/60">
                            <div>
                                <h3 className="text-xl font-bold font-mono text-white flex items-center space-x-2">
                                    {editingPlayer ? (
                                        <>
                                            <Pencil className="w-5 h-5 text-amber-400" />
                                            <span>Edit Player: {editingPlayer.name}</span>
                                        </>
                                    ) : (
                                        <>
                                            <PlusCircle className="w-5 h-5 text-fuchsia-400" />
                                            <span>Add Player Category-Wise</span>
                                        </>
                                    )}
                                </h3>
                                <p className="text-xs font-mono text-purple-300/70 mt-0.5">
                                    {editingPlayer 
                                        ? 'Update player details, category tier, or career statistics.' 
                                        : 'Create a new player and assign them directly to an auction category.'}
                                </p>
                            </div>
                            <button
                                onClick={() => setModalOpen(false)}
                                className="p-1 rounded-lg text-purple-400 hover:text-white hover:bg-purple-900/60 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitPlayer} className="space-y-5">
                            {/* Category Selection */}
                            <div>
                                <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                    Select Category *
                                </label>
                                <select
                                    value={formData.category_id}
                                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                                    required
                                    disabled={editingPlayer && editingPlayer.status === 'SOLD'}
                                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0 disabled:opacity-50"
                                >
                                    {categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            Category {c.code} — Base: {c.base_price} TK | Opening: {c.opening_bid} TK ({c.name})
                                        </option>
                                    ))}
                                </select>
                                {formErrors.category_id && (
                                    <span className="text-xs text-rose-400 mt-1 block">{formErrors.category_id}</span>
                                )}
                            </div>

                            {/* Player Name & Role */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                        Player Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Shakib Al Hasan / Virat Kohli"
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
                                        Playing Role *
                                    </label>
                                    <select
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0"
                                    >
                                        <option value="All-Rounder">All-Rounder</option>
                                        <option value="Batsman">Batsman</option>
                                        <option value="Bowler">Bowler</option>
                                        <option value="Wicket-Keeper">Wicket-Keeper</option>
                                    </select>
                                </div>
                            </div>

                            {/* Player Profile Photo Upload */}
                            <div className="p-3.5 bg-zinc-900/60 rounded-xl border border-zinc-800 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-300 font-bold flex items-center space-x-1.5">
                                        <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
                                        <span>Player Profile Photo</span>
                                    </label>
                                    {formData.image_preview && (
                                        <button
                                            type="button"
                                            onClick={handleClearImage}
                                            className="text-[11px] font-mono text-rose-400 hover:text-rose-300 transition-colors"
                                        >
                                            Remove Photo
                                        </button>
                                    )}
                                </div>

                                <div className="flex items-center space-x-4">
                                    {/* Photo Preview Box */}
                                    <div className="w-16 h-16 rounded-xl border border-zinc-700 bg-zinc-950 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-inner">
                                        {formData.image_preview ? (
                                            <img 
                                                src={formData.image_preview} 
                                                alt="Player Preview" 
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-zinc-900 flex items-center justify-center font-mono font-bold text-xs text-zinc-500">
                                                {formData.name ? formData.name.substring(0, 2).toUpperCase() : 'PIC'}
                                            </div>
                                        )}
                                    </div>

                                    {/* Upload Button & URL Input */}
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center space-x-2">
                                            <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-mono text-white flex items-center space-x-1.5 border border-zinc-750 transition-colors">
                                                <Upload className="w-3.5 h-3.5 text-zinc-300" />
                                                <span>Upload Photo (JPG/PNG/WebP)</span>
                                                <input 
                                                    type="file" 
                                                    accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif" 
                                                    onChange={handleFileChange} 
                                                    className="hidden" 
                                                />
                                            </label>
                                        </div>

                                        <div className="flex items-center space-x-1.5">
                                            <LinkIcon className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" />
                                            <input 
                                                type="text"
                                                placeholder="Or paste photo image URL (https://... or /storage/...)"
                                                value={formData.image_url}
                                                onChange={(e) => setFormData((prev) => ({ 
                                                    ...prev, 
                                                    image_url: e.target.value, 
                                                    image_file: null,
                                                    image_preview: e.target.value 
                                                }))}
                                                className="w-full bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 text-[11px] font-mono text-zinc-300 placeholder-zinc-600 focus:border-zinc-500 focus:ring-0"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Batting & Bowling Style */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                        Batting Style
                                    </label>
                                    <select
                                        value={formData.batting_style}
                                        onChange={(e) => setFormData({ ...formData, batting_style: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0"
                                    >
                                        <option value="Right-hand bat">Right-hand bat</option>
                                        <option value="Left-hand bat">Left-hand bat</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                        Bowling Style
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Right-arm fast / Off break"
                                        value={formData.bowling_style}
                                        onChange={(e) => setFormData({ ...formData, bowling_style: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0"
                                    />
                                </div>
                            </div>

                            {/* Jersey & Nationality */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                        Jersey Number
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="999"
                                        placeholder="e.g. 7, 18, 75"
                                        value={formData.jersey_number}
                                        onChange={(e) => setFormData({ ...formData, jersey_number: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-mono uppercase tracking-wider text-zinc-300 mb-1.5">
                                        Nationality
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.nationality}
                                        onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs font-mono text-white focus:border-white focus:ring-0"
                                    />
                                </div>
                            </div>

                            {/* Statistics Grid */}
                            <div>
                                <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-2">
                                    Career Statistics (Optional)
                                </label>
                                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                    <div>
                                        <span className="text-[10px] text-zinc-500 uppercase font-mono block mb-1">Matches</span>
                                        <input
                                            type="number"
                                            min="0"
                                            placeholder="0"
                                            value={formData.matches_played}
                                            onChange={(e) => setFormData({ ...formData, matches_played: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs font-mono text-white text-center"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 uppercase font-mono block mb-1">Runs</span>
                                        <input
                                            type="number"
                                            min="0"
                                            placeholder="0"
                                            value={formData.runs}
                                            onChange={(e) => setFormData({ ...formData, runs: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs font-mono text-white text-center"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 uppercase font-mono block mb-1">Bat Avg</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="0.0"
                                            value={formData.batting_average}
                                            onChange={(e) => setFormData({ ...formData, batting_average: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs font-mono text-white text-center"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 uppercase font-mono block mb-1">Strike Rate</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="0.0"
                                            value={formData.strike_rate}
                                            onChange={(e) => setFormData({ ...formData, strike_rate: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs font-mono text-white text-center"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 uppercase font-mono block mb-1">Wickets</span>
                                        <input
                                            type="number"
                                            min="0"
                                            placeholder="0"
                                            value={formData.wickets}
                                            onChange={(e) => setFormData({ ...formData, wickets: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs font-mono text-white text-center"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-zinc-500 uppercase font-mono block mb-1">Economy</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="0.0"
                                            value={formData.economy_rate}
                                            onChange={(e) => setFormData({ ...formData, economy_rate: e.target.value })}
                                            className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-xs font-mono text-white text-center"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Form Actions */}
                            <div className="flex justify-end space-x-3 pt-4 border-t border-purple-900/60">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-xl bg-[#160733] hover:bg-purple-900 text-purple-300 font-mono text-xs transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-indigo-600 hover:from-purple-500 hover:via-fuchsia-500 hover:to-indigo-500 text-white font-mono font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50 shadow-lg shadow-purple-950"
                                >
                                    {submitting 
                                        ? 'Saving Changes...' 
                                        : editingPlayer 
                                        ? 'Update Player' 
                                        : 'Save Player to Category'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
