'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Lock, Mail, ArrowRight, Sparkles } from 'lucide-react';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();
            if (data.success) {
                window.location.href = '/';
            } else {
                setError(data.message || 'Invalid credentials');
            }
        } catch (err: any) {
            setError(err.message || 'Network error');
        } finally {
            setLoading(false);
        }
    };

    const handleQuickSwitch = async (userId: number) => {
        setLoading(true);
        try {
            const res = await fetch('/api/auth/switch-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId }),
            });
            if (res.ok) {
                window.location.href = '/';
            }
        } catch (e) {} finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#030717] text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-mono relative">
            <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(14,165,233,0.18),transparent)] pointer-events-none" />

            <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-700 via-indigo-700 to-cyan-500 shadow-xl border border-sky-400/50 mb-4">
                    <Shield className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    AMBAGAN PREMIER LEAGUE
                </h2>
                <p className="mt-1 text-xs text-sky-300 font-bold tracking-widest uppercase">
                    Live Draft & Auction Arena Portal
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
                <div className="bg-[#061129] py-8 px-6 sm:px-10 shadow-2xl rounded-2xl border border-blue-900/60 space-y-6">
                    {error && (
                        <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-600 text-rose-300 text-xs">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-4 text-xs">
                        <div>
                            <label className="block text-sky-300 font-bold mb-1">Email Address</label>
                            <div className="relative">
                                <Mail className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="admin@apl.com or manager email"
                                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#08183a] border border-blue-900 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sky-300 font-bold mb-1">Password</label>
                            <div className="relative">
                                <Lock className="w-4 h-4 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#08183a] border border-blue-900 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-blue-950 disabled:opacity-50 flex items-center justify-center space-x-2"
                        >
                            <span>{loading ? 'Signing in...' : 'Sign In to Draft Arena'}</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </form>

                    {/* 1-Click Fast Demo Login Buttons */}
                    <div className="pt-4 border-t border-blue-900/60 text-center">
                        <div className="text-[10px] uppercase tracking-widest text-sky-400 font-bold mb-3 flex items-center justify-center space-x-1.5">
                            <Sparkles className="w-3 h-3 text-cyan-400" />
                            <span>1-Click Fast Demo Access</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <button
                                type="button"
                                onClick={() => handleQuickSwitch(1)}
                                className="p-2.5 rounded-xl bg-[#08183a] hover:bg-blue-900 border border-blue-800 text-sky-200 transition-colors font-bold text-left"
                            >
                                <div className="text-white font-bold">Chief Auctioneer</div>
                                <div className="text-[10px] text-sky-400">Admin Role</div>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleQuickSwitch(2)}
                                className="p-2.5 rounded-xl bg-[#08183a] hover:bg-blue-900 border border-blue-800 text-sky-200 transition-colors font-bold text-left"
                            >
                                <div className="text-white font-bold">Dhaka Dynamites</div>
                                <div className="text-[10px] text-cyan-300">Manager Role</div>
                            </button>
                        </div>
                    </div>

                    <div className="text-center pt-2">
                        <Link href="/" className="text-xs text-sky-400 hover:text-white transition-colors">
                            ← Return to Live Auction Floor as Spectator
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
