import React, { useState } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import { 
    Radio, 
    Users, 
    Shield, 
    Volume2, 
    VolumeX, 
    ChevronDown, 
    LogOut, 
    UserCheck, 
    Layers, 
    CircleDot,
    Tv
} from 'lucide-react';
import { sound } from './SoundEffects';

export default function Navbar({ wsConnected = true }) {
    const { auth, available_users } = usePage().props;
    const currentUser = auth?.user;
    const [soundOn, setSoundOn] = useState(true);
    const [switchOpen, setSwitchOpen] = useState(false);

    const toggleSound = () => {
        const state = sound.toggleMute();
        setSoundOn(state);
    };

    const handleSwitch = (userId) => {
        setSwitchOpen(false);
        router.post(route('user.switch', userId), {}, {
            preserveScroll: true,
        });
    };

    const handleLogout = () => {
        router.post(route('logout'));
    };

    const currentPath = window.location.pathname;

    return (
        <header className="sticky top-0 z-50 bg-[#0a0418]/90 backdrop-blur-md border-b border-purple-500/20 text-white shadow-[0_4px_20px_rgba(10,4,24,0.6)]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Brand / Logo */}
                    <div className="flex items-center space-x-6">
                        <Link href="/" className="flex items-center space-x-3 group">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 via-fuchsia-600 to-indigo-700 border border-purple-400/40 flex items-center justify-center font-mono font-black text-white text-base tracking-tighter shadow-[0_0_20px_rgba(168,85,247,0.4)] group-hover:scale-105 transition-all">
                                PD
                            </div>
                            <div>
                                <span className="font-extrabold tracking-tight text-lg text-white font-mono flex items-center">
                                    PLAYER<span className="text-purple-400 ml-0.5">DRAFT</span>
                                </span>
                                <div className="flex items-center space-x-1.5 -mt-0.5">
                                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-fuchsia-400 animate-pulse shadow-[0_0_8px_#e879f9]"></span>
                                    <span className="text-[10px] uppercase font-mono tracking-widest text-purple-300/80 font-bold">
                                        LIVE BROADCAST
                                    </span>
                                </div>
                            </div>
                        </Link>

                        {/* Navigation Tabs */}
                        <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-purple-900/60">
                            <Link
                                href="/"
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all flex items-center space-x-1.5 ${
                                    currentPath === '/' 
                                        ? 'bg-purple-900/60 text-purple-100 border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.25)]' 
                                        : 'text-purple-200/70 hover:text-white hover:bg-purple-950/40'
                                }`}
                            >
                                <Radio className="w-3.5 h-3.5 text-fuchsia-400" />
                                <span>Auction Floor</span>
                            </Link>
                            <Link
                                href="/teams"
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all flex items-center space-x-1.5 ${
                                    currentPath.startsWith('/teams')
                                        ? 'bg-purple-900/60 text-purple-100 border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.25)]' 
                                        : 'text-purple-200/70 hover:text-white hover:bg-purple-950/40'
                                }`}
                            >
                                <Shield className="w-3.5 h-3.5 text-purple-400" />
                                <span>Team Squads</span>
                            </Link>
                            <Link
                                href="/players"
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all flex items-center space-x-1.5 ${
                                    currentPath.startsWith('/players')
                                        ? 'bg-purple-900/60 text-purple-100 border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.25)]' 
                                        : 'text-purple-200/70 hover:text-white hover:bg-purple-950/40'
                                }`}
                            >
                                <Users className="w-3.5 h-3.5 text-purple-300" />
                                <span>Player Catalog</span>
                            </Link>
                            <Link
                                href="/audience"
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide uppercase transition-all flex items-center space-x-1.5 ${
                                    currentPath.startsWith('/audience') || currentPath.startsWith('/broadcast')
                                        ? 'bg-purple-900/60 text-purple-100 border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.25)]' 
                                        : 'text-purple-200/70 hover:text-white hover:bg-purple-950/40'
                                }`}
                            >
                                <Tv className="w-3.5 h-3.5 text-amber-400" />
                                <span>Audience Screen</span>
                            </Link>
                        </nav>
                    </div>

                    {/* Right Controls: Audio, Identity Switcher, User Menu */}
                    <div className="flex items-center space-x-3">
                        {/* Audio Mute Toggle */}
                        <button
                            onClick={toggleSound}
                            title={soundOn ? 'Mute Auction Sound Effects' : 'Unmute Auction Sound Effects'}
                            className="p-2 rounded-lg bg-[#140a28] border border-purple-500/20 hover:border-purple-400/50 text-purple-300 hover:text-white transition-all shadow-sm"
                        >
                            {soundOn ? <Volume2 className="w-4 h-4 text-fuchsia-400" /> : <VolumeX className="w-4 h-4 text-purple-400/50" />}
                        </button>

                        {/* Quick Role / Team Switcher Dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => setSwitchOpen(!switchOpen)}
                                className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#140a28] border border-purple-500/20 hover:border-purple-400/50 text-xs font-mono text-purple-100 hover:bg-[#1c0d38] transition-all shadow-sm"
                            >
                                <UserCheck className="w-3.5 h-3.5 text-purple-400" />
                                <span className="max-w-[130px] truncate">
                                    {currentUser ? (
                                        currentUser.is_admin ? 'Auctioneer (Admin)' : (currentUser.team?.name || currentUser.name)
                                    ) : 'Select Identity'}
                                </span>
                                <ChevronDown className="w-3 h-3 text-purple-400/60" />
                            </button>

                            {switchOpen && (
                                <>
                                    <div 
                                        className="fixed inset-0 z-40" 
                                        onClick={() => setSwitchOpen(false)} 
                                    />
                                    <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#0f0722] border border-purple-500/30 shadow-[0_10px_35px_rgba(0,0,0,0.8)] py-2 z-50 text-xs overflow-hidden backdrop-blur-md">
                                        <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-purple-400 border-b border-purple-900/60 mb-1 font-bold">
                                            Instant Role Switcher (Test / Demo)
                                        </div>
                                        {available_users?.map((u) => {
                                            const isCurrent = currentUser?.id === u.id;
                                            return (
                                                <button
                                                    key={u.id}
                                                    onClick={() => handleSwitch(u.id)}
                                                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-purple-950/60 transition-colors ${
                                                        isCurrent ? 'bg-purple-900/40 text-white font-medium' : 'text-purple-200'
                                                    }`}
                                                >
                                                    <div className="flex items-center space-x-2.5">
                                                        <span 
                                                            className="w-2.5 h-2.5 rounded-full flex-shrink-0 shadow-sm"
                                                            style={{ backgroundColor: u.team_color || '#a855f7' }}
                                                        />
                                                        <div>
                                                            <div className="font-semibold text-white">
                                                                {u.team_name || u.name}
                                                            </div>
                                                            <div className="text-[10px] text-purple-300/60 font-mono">
                                                                {u.role === 'ADMIN' ? 'Chief Auctioneer' : `Manager • ${u.team_short_code || 'Team'}`}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {isCurrent && (
                                                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-fuchsia-300 border border-purple-500/40 font-bold">
                                                            ACTIVE
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* User logout / login */}
                        {currentUser ? (
                            <button
                                onClick={handleLogout}
                                title="Sign out"
                                className="p-2 rounded-lg bg-[#140a28] border border-purple-500/20 hover:border-red-500/40 text-purple-300 hover:text-red-400 transition-all shadow-sm"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        ) : (
                            <Link
                                href={route('login')}
                                className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(168,85,247,0.3)]"
                            >
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
