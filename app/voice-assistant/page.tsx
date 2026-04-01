"use client";

import { useState, useEffect } from "react";
import {
    LayoutDashboard,
    Wallet,
    LogOut,
    ChevronLeft,
    ChevronRight,
    Sun,
    Moon,
    Tags,
    BrainCircuit,
    Sparkles,
    Mic2,
    Banknote,
    Settings
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTheme } from "../components/ThemeProvider";
import { useLanguage } from "../components/LanguageContext";
import VoiceAssistant from "../components/VoiceAssistant"; // This component needs to be updated
import SubscribeButton from "../components/SubscribeButton";
import { hasActiveAI } from "../lib/subscription";

export default function VoiceAssistantPage() {
    const router = useRouter();
    const { theme, toggleTheme } = useTheme();
    const { t } = useLanguage();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);

    useEffect(() => {
        const init = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push("/");
                return;
            }
            setUser(session.user);

            const { data: profileData } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", session.user.id)
                .single();
            setProfile(profileData);
        };
        init();
    }, [router]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/";
    };

    if (!user) return null;

    return (
        <div className="h-screen flex bg-zinc-50 dark:bg-[#0c0d0c] text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-300 overflow-hidden relative">
            {/* Sidebar */}
            <aside className="w-72 bg-white/60 dark:bg-[#141614]/80 backdrop-blur-xl border-r border-zinc-100 dark:border-[#1f211f] hidden md:flex flex-col relative z-20 shadow-[10px_0_30px_-15px_rgba(0,0,0,0.05)] dark:shadow-none">
                <div className="p-8 flex items-center gap-4">
                    <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 p-3 rounded-2xl shadow-emerald-500/30 shadow-lg">
                        <Wallet className="w-7 h-7 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold tracking-tighter text-zinc-900 dark:text-white">Spender<span className="text-emerald-600 dark:text-emerald-400">.</span></h2>
                </div>

                <div className="px-8 py-3 text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-2 mt-4">
                    {t('menu')}
                </div>

                <nav className="flex-1 px-4 space-y-2">
                    <a href="/dashboard" className="flex items-center gap-4 px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-[#1c1e1c] hover:text-emerald-600 dark:hover:text-emerald-400 rounded-2xl font-semibold transition-all group">
                        <LayoutDashboard className="w-5 h-5 ml-1" />
                        {t('dashboard')}
                    </a>
                    <a href="/categories" className="flex items-center gap-4 px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-[#1c1e1c] hover:text-emerald-600 dark:hover:text-emerald-400 rounded-2xl font-semibold transition-all group">
                        <Tags className="w-5 h-5 ml-1" />
                        {t('categories')}
                    </a>
                    <a href="/voice-assistant" className="flex items-center gap-4 px-4 py-3.5 bg-white dark:bg-[#1c1e1c] text-emerald-600 dark:text-emerald-400 rounded-2xl font-semibold transition-all shadow-lg shadow-emerald-500/20 dark:shadow-emerald-400/10 border border-emerald-50 dark:border-[#2a2c2a] relative group">
                        <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-r-full shadow-[0_0_10px_rgba(16,185,129,0.8)]"></div>
                        <BrainCircuit className="w-5 h-5 ml-1" />
                        {t('aiAssistant')}
                    </a>
                    <a href="/settings" className="flex items-center gap-4 px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-[#1c1e1c] hover:text-emerald-600 dark:hover:text-emerald-400 rounded-2xl font-semibold transition-all group">
                        <Settings className="w-5 h-5 ml-1" />
                        {t('settings')}
                    </a>
                </nav>

                <div className="p-6">
                    {user && profile && !['active', 'trialing'].includes(profile.subscription_status) && (
                        <div className="mb-6 px-2">
                            <SubscribeButton userId={user.id} />
                        </div>
                    )}

                    <button onClick={handleLogout} className="flex items-center justify-center gap-3 w-full px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-2xl font-semibold transition-all group">
                        <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        {t('logout')}
                    </button>
                </div>
            </aside>

            {/* Mobile Only Header (Consistent with Dashboard) */}
            <header className="md:hidden flex items-center justify-between bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl p-4 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-lg mb-6">
                <div className="flex items-center gap-2">
                    <div className="bg-emerald-600 p-2 rounded-xl">
                        <Wallet className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xl font-semibold tracking-tighter dark:text-white">Spender<span className="text-emerald-500">.</span></span>
                </div>
                <div className="flex items-center gap-2">
                    {user && profile && !['active', 'trialing'].includes(profile.subscription_status) && (
                        <SubscribeButton userId={user.id} />
                    )}
                    <button
                        onClick={toggleTheme}
                        className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 active:scale-95 transition-all"
                    >
                        {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-emerald-500" />}
                    </button>
                    <button
                        onClick={async () => { await supabase.auth.signOut(); window.location.href = "/"; }}
                        className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-500/20 active:scale-95 transition-all"
                    >
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            </header>

            {/* Main content */}
            <main className="flex-1 overflow-y-auto pb-24 md:pb-0">
                <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-10 space-y-12 py-10 md:py-16">
                    <div className="text-center space-y-4">
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full text-xs font-bold uppercase tracking-widest border border-emerald-500/20 shadow-inner">
                            <Sparkles className="w-3.5 h-3.5" /> {t('aiPromoBadge')}
                        </div>
                        <h1 className="text-4xl md:text-5xl font-semibold text-zinc-900 dark:text-white tracking-tight leading-tight">
                            {t('aiHeaderPrefix')}<span className="bg-gradient-to-r from-emerald-600 to-emerald-400 bg-clip-text text-transparent">{t('aiHeaderSuffix')}</span>
                        </h1>
                        <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-xl mx-auto text-lg leading-relaxed">
                            {t('aiDescription')}
                        </p>
                    </div>

                    {!profile || !hasActiveAI(profile) ? (
                        <div className="max-w-2xl mx-auto p-12 rounded-[40px] bg-white dark:bg-[#141614] border border-zinc-100 dark:border-[#1f211f] shadow-2xl text-center space-y-8 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-bl-full -z-0 group-hover:scale-110 transition-transform duration-700"></div>
                            <div className="relative z-10 space-y-6">
                                <div className="p-4 bg-emerald-500/10 rounded-3xl inline-block">
                                    <Sparkles className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <h2 className="text-3xl font-semibold text-zinc-900 dark:text-white">{t('joinAiPro')}</h2>
                                <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-md mx-auto">
                                    {t('aiProDescription')}
                                </p>
                                <div className="pt-4 flex justify-center">
                                    {user && <SubscribeButton userId={user.id} />}
                                </div>
                                <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-400">
                                    {t('freeTrial')}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <VoiceAssistant userId={user.id} />
                    )}

                    {/* View Transactions CTA */}
                    <div className="flex justify-center">
                        <Link
                            href="/voice-assistant/history"
                            className="group flex items-center gap-3 px-8 py-4 bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-100 text-white dark:text-zinc-900 rounded-2xl font-semibold text-sm shadow-xl hover:shadow-2xl hover:-translate-y-0.5 active:translate-y-0 transition-all"
                        >
                            <Banknote className="w-5 h-5" />
                            {t('viewHistory')}
                            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-20">
                        <div className="p-8 rounded-3xl bg-white dark:bg-[#141614] border border-zinc-100 dark:border-[#1f211f] shadow-xl hover:translate-y-[-4px] transition-all">
                            <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 font-bold text-xl">1</div>
                            <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-3">{t('multilingualIntent')}</h3>
                            <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed font-medium">{t('multilingualDescription')}</p>
                        </div>
                        <div className="p-8 rounded-3xl bg-white dark:bg-[#141614] border border-zinc-100 dark:border-[#1f211f] shadow-xl hover:translate-y-[-4px] transition-all">
                            <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 font-bold text-xl">2</div>
                            <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-3">{t('autoCategorization')}</h3>
                            <p className="text-zinc-500 dark:text-zinc-400 text-sm leading-relaxed font-medium">{t('autoCategorizationDescription')}</p>
                        </div>
                    </div>
                </div>
            </main >

            {/* Mobile Bottom Navigation */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#141614]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-[#1f211f] flex justify-around items-center px-2 py-3 z-50 safe-area-pb shadow-[0_-10px_30px_rgba(0,0,0,0.05)] dark:shadow-none">
                <a href="/dashboard" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    <LayoutDashboard className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('dashboard')}</span>
                </a>
                <a href="/categories" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    <Tags className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('categories')}</span>
                </a>
                <a href="/voice-assistant" className="flex flex-col items-center gap-1.5 p-2 text-emerald-600 dark:text-emerald-400">
                    <BrainCircuit className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('aiAssistant')}</span>
                </a>
                <a href="/settings" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    <Settings className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('settings')}</span>
                </a>
            </nav>
        </div >
    );
}
