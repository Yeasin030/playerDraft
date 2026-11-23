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
        <header className="sticky top-0 z-50 bg-black/95 backdrop-blur-md border-b border-zinc-800 text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Brand / Logo */}
                    <div className="flex items-center space-x-6">
                        <Link href="/" className="flex items-center space-x-3 group">
                            <div className="w-8 h-8 rounded bg-zinc-900 border border-zinc-700 flex items-center justify-center font-mono font-black text-white text-base tracking-tighter group-hover:border-zinc-500 transition-colors">
                                PD
                            </div>
                            <div>
                                <span className="font-extrabold tracking-tight text-lg text-white font-mono">
                                    PLAYER<span className="text-zinc-500">DRAFT</span>
                                </span>
                                <div className="flex items-center space-x-1.5 -mt-1">
                                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                    <span className="text-[10px] uppercase font-mono tracking-widest text-zinc-400">
                                        LIVE BROADCAST
                                    </span>
                                </div>
                            </div>
                        </Link>

                        {/* Navigation Tabs */}
                        <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-zinc-800">
                            <Link
                                href="/"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${
                                    currentPath === '/' 
                                        ? 'bg-zinc-800 text-white border border-zinc-700' 
                                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                                }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Radio className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Auction Floor</span>
                                </span>
                            </Link>
                            <Link
                                href="/teams"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${
                                    currentPath.startsWith('/teams')
                                        ? 'bg-zinc-800 text-white border border-zinc-700' 
                                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                                }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Shield className="w-3.5 h-3.5" />
                                    <span>Team Squads</span>
                                </span>
                            </Link>
                            <Link
                                href="/players"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${
                                    currentPath.startsWith('/players')
                                        ? 'bg-zinc-800 text-white border border-zinc-700' 
                                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                                }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Users className="w-3.5 h-3.5" />
                                    <span>Player Catalog</span>
                                </span>
                            </Link>
                            <Link
                                href="/audience"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${
                                    currentPath.startsWith('/audience') || currentPath.startsWith('/broadcast')
                                        ? 'bg-zinc-800 text-white border border-zinc-700' 
                                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                                }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Tv className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Audience Screen</span>
                                </span>
                            </Link>
                        </nav>
                    </div>

                    {/* Right Controls: WS Status, Audio, Identity Switcher, User Menu */}
                    <div className="flex items-center space-x-3">
                        {/* Audio Mute Toggle */}
                        <button
                            onClick={toggleSound}
                            title={soundOn ? 'Mute Auction Sound Effects' : 'Unmute Auction Sound Effects'}
                            className="p-2 rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-white transition-colors"
                        >
                            {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-zinc-500" />}
                        </button>

                        {/* Quick Role / Team Switcher Dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => setSwitchOpen(!switchOpen)}
                                className="flex items-center space-x-2 px-3 py-1.5 rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-mono text-zinc-200 transition-colors"
                            >
                                <UserCheck className="w-3.5 h-3.5 text-zinc-400" />
                                <span className="max-w-[130px] truncate">
                                    {currentUser ? (
                                        currentUser.is_admin ? 'Auctioneer (Admin)' : (currentUser.team?.name || currentUser.name)
                                    ) : 'Select Identity'}
                                </span>
                                <ChevronDown className="w-3 h-3 text-zinc-500" />
                            </button>

                            {switchOpen && (
                                <>
                                    <div 
                                        className="fixed inset-0 z-40" 
                                        onClick={() => setSwitchOpen(false)} 
                                    />
                                    <div className="absolute right-0 mt-2 w-72 rounded-lg bg-zinc-950 border border-zinc-800 shadow-2xl py-2 z-50 text-xs">
                                        <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500 border-b border-zinc-800 mb-1">
                                            Instant Role Switcher (Test / Demo)
                                        </div>
                                        {available_users?.map((u) => {
                                            const isCurrent = currentUser?.id === u.id;
                                            return (
                                                <button
                                                    key={u.id}
                                                    onClick={() => handleSwitch(u.id)}
                                                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-zinc-900 transition-colors ${
                                                        isCurrent ? 'bg-zinc-900/80 text-white font-medium' : 'text-zinc-300'
                                                    }`}
                                                >
                                                    <div className="flex items-center space-x-2.5">
                                                        <span 
                                                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                                            style={{ backgroundColor: u.team_color || '#a1a1aa' }}
                                                        />
                                                        <div>
                                                            <div className="font-medium text-white">
                                                                {u.team_name || u.name}
                                                            </div>
                                                            <div className="text-[10px] text-zinc-500 font-mono">
                                                                {u.role === 'ADMIN' ? 'Chief Auctioneer' : `Manager • ${u.team_short_code || 'Team'}`}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {isCurrent && (
                                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-emerald-400 border border-emerald-500/30">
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
                                className="p-2 rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-red-400 transition-colors"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        ) : (
                            <Link
                                href={route('login')}
                                className="px-3 py-1.5 rounded bg-zinc-100 hover:bg-white text-black text-xs font-semibold uppercase tracking-wider transition-colors"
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

