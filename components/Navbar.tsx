'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    Radio,
    Users,
    Shield,
    Volume2,
    VolumeX,
    ChevronDown,
    LogOut,
    UserCheck,
    Tv
} from 'lucide-react';
import { sound } from './SoundEffects';

export default function Navbar({ currentUser: initialUser }: { currentUser?: any }) {
    const pathname = usePathname();
    const router = useRouter();
    const [currentUser, setCurrentUser] = useState(initialUser || null);
    const [availableUsers, setAvailableUsers] = useState<any[]>([]);
    const [soundOn, setSoundOn] = useState(true);
    const [switchOpen, setSwitchOpen] = useState(false);

    useEffect(() => {
        if (initialUser) setCurrentUser(initialUser);
    }, [initialUser]);

    useEffect(() => {
        // Fetch current user & available switchable users
        fetch('/api/auth/me')
            .then((r) => r.json())
            .then((d) => {
                if (d.user) setCurrentUser(d.user);
            })
            .catch(() => {});

        fetch('/api/auth/users')
            .then((r) => r.json())
            .then((d) => {
                if (d.users) setAvailableUsers(d.users);
            })
            .catch(() => {});
    }, []);

    const toggleSound = () => {
        const state = sound.toggleMute();
        setSoundOn(state);
    };

    const handleSwitch = async (userId: number) => {
        setSwitchOpen(false);
        try {
            const res = await fetch('/api/auth/switch-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId }),
            });
            if (res.ok) {
                const data = await res.json();
                setCurrentUser(data.user);
                window.location.reload();
            }
        } catch (e) {}
    };

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        setCurrentUser(null);
        window.location.href = '/login';
    };

    return (
        <header className="sticky top-0 z-50 bg-[#030717]/95 backdrop-blur-md border-b border-blue-900/60 text-white shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Brand / Logo */}
                    <div className="flex items-center space-x-6">
                        <Link href="/" className="flex items-center space-x-2.5 sm:space-x-3 group flex-shrink-0">
                            <div className="h-8 px-2 rounded bg-[#091533] border border-blue-700/60 flex items-center justify-center font-mono font-black text-sky-400 text-sm tracking-tight group-hover:border-cyan-400 shadow-sm transition-colors flex-shrink-0">
                                APL
                            </div>
                            <div className="flex-shrink-0 whitespace-nowrap">
                                <span className="font-extrabold tracking-tight text-sm sm:text-base md:text-lg text-white font-mono leading-none whitespace-nowrap block">
                                    Ambagan <span className="text-sky-400">Premier League</span>
                                </span>
                                <div className="flex items-center space-x-2 mt-1 whitespace-nowrap">
                                    <span className="relative flex h-2 w-2 flex-shrink-0">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-400 shadow-[0_0_8px_#c084fc]"></span>
                                    </span>
                                    <span className="text-xs sm:text-sm uppercase font-mono tracking-wider font-black shimmer-text whitespace-nowrap">
                                        &copy; BY ROKON MAHMUD
                                    </span>
                                </div>
                            </div>
                        </Link>

                        {/* Navigation Tabs */}
                        <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-blue-900/60">
                            <Link
                                href="/"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${pathname === '/'
                                    ? 'bg-blue-900/70 text-white border border-blue-600 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                                    : 'text-slate-300 hover:text-white hover:bg-blue-950/60'
                                    }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Radio className="w-3.5 h-3.5 text-cyan-400" />
                                    <span>Auction Floor</span>
                                </span>
                            </Link>
                            <Link
                                href="/teams"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${pathname.startsWith('/teams')
                                    ? 'bg-blue-900/70 text-white border border-blue-600 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                                    : 'text-slate-300 hover:text-white hover:bg-blue-950/60'
                                    }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Shield className="w-3.5 h-3.5 text-sky-400" />
                                    <span>Team Squads</span>
                                </span>
                            </Link>
                            <Link
                                href="/players"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${pathname.startsWith('/players')
                                    ? 'bg-blue-900/70 text-white border border-blue-600 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                                    : 'text-slate-300 hover:text-white hover:bg-blue-950/60'
                                    }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Users className="w-3.5 h-3.5 text-indigo-400" />
                                    <span>Player Catalog</span>
                                </span>
                            </Link>
                            <Link
                                href="/audience"
                                className={`px-3 py-1.5 rounded-md text-xs font-medium tracking-wide uppercase transition-colors ${pathname.startsWith('/audience')
                                    ? 'bg-blue-900/70 text-white border border-blue-600 shadow-[0_0_12px_rgba(56,189,248,0.25)]'
                                    : 'text-slate-300 hover:text-white hover:bg-blue-950/60'
                                    }`}
                            >
                                <span className="flex items-center space-x-1.5">
                                    <Tv className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Audience Screen</span>
                                </span>
                            </Link>
                        </nav>
                    </div>

                    {/* Right Controls: Audio, Identity Switcher, User Menu */}
                    <div className="flex items-center space-x-3">
                        {/* Audio Mute Toggle */}
                        <button
                            onClick={toggleSound}
                            title={soundOn ? 'Mute Auction Sound Effects' : 'Unmute Auction Sound Effects'}
                            className="p-2 rounded-lg bg-[#071330] border border-blue-900/60 hover:border-blue-700 text-slate-300 hover:text-white transition-colors"
                        >
                            {soundOn ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                        </button>

                        {/* Quick Role / Team Switcher Dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => setSwitchOpen(!switchOpen)}
                                className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#071330] border border-blue-900/60 hover:border-blue-700 text-xs font-mono text-slate-200 transition-colors"
                            >
                                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                                <span className="max-w-[130px] truncate">
                                    {currentUser ? (
                                        currentUser.is_admin ? 'Auctioneer (Admin)' : (currentUser.team?.name || currentUser.name)
                                    ) : 'Select Identity'}
                                </span>
                                <ChevronDown className="w-3 h-3 text-slate-400" />
                            </button>

                            {switchOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-40"
                                        onClick={() => setSwitchOpen(false)}
                                    />
                                    <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#050e24] border border-blue-900/80 shadow-2xl py-2 z-50 text-xs">
                                        <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-sky-400 border-b border-blue-900/60 mb-1 font-bold">
                                            Instant Role Switcher (Test / Demo)
                                        </div>
                                        {availableUsers?.map((u) => {
                                            const isCurrent = currentUser?.id === u.id;
                                            return (
                                                <button
                                                    key={u.id}
                                                    onClick={() => handleSwitch(u.id)}
                                                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-blue-950/80 transition-colors ${isCurrent ? 'bg-blue-900/60 text-white font-medium' : 'text-slate-300'
                                                        }`}
                                                >
                                                    <div className="flex items-center space-x-2.5">
                                                        <span
                                                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                                            style={{ backgroundColor: u.team_color || '#38bdf8' }}
                                                        />
                                                        <div>
                                                            <div className="font-medium text-white">
                                                                {u.team_name || u.name}
                                                            </div>
                                                            <div className="text-[10px] text-sky-300/70 font-mono">
                                                                {u.role === 'ADMIN' ? 'Chief Auctioneer' : `Manager • ${u.team_short_code || 'Team'}`}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {isCurrent && (
                                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-950 text-cyan-300 border border-cyan-500/40">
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
                                className="p-2 rounded-lg bg-[#071330] border border-blue-900/60 hover:border-red-900/60 text-slate-400 hover:red-400 transition-colors"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        ) : (
                            <Link
                                href="/login"
                                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold uppercase tracking-wider transition-colors shadow"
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
