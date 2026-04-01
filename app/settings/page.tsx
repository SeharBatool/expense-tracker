"use client";

import { useState, useEffect } from "react";
import { 
    LayoutDashboard, 
    Wallet, 
    Tags, 
    BrainCircuit, 
    Settings, 
    LogOut, 
    Sun, 
    Moon, 
    Globe, 
    User, 
    Monitor,
    ChevronRight,
    Check
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useRouter } from "next/navigation";
import { useTheme } from "../components/ThemeProvider";
import { useLanguage } from "../components/LanguageContext";
import SubscribeButton from "../components/SubscribeButton";

export default function SettingsPage() {
    const router = useRouter();
    const { theme, toggleTheme } = useTheme();
    const { language, setLanguage, t } = useLanguage();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);

    useEffect(() => {
        const checkAuth = async () => {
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
        checkAuth();
    }, [router]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/";
    };

    if (!user) return null;

    return (
        <div className="h-screen flex bg-[#F8F9FA] dark:bg-[#080808] text-zinc-900 dark:text-zinc-100 font-sans transition-all duration-500 overflow-hidden relative">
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
                    <a href="/voice-assistant" className="flex items-center gap-4 px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-[#1c1e1c] hover:text-emerald-600 dark:hover:text-emerald-400 rounded-2xl font-semibold transition-all group">
                        <BrainCircuit className="w-5 h-5 ml-1" />
                        {t('aiAssistant')}
                    </a>
                    <a href="/settings" className="flex items-center gap-4 px-4 py-3.5 bg-white dark:bg-[#1c1e1c] text-emerald-600 dark:text-emerald-400 rounded-2xl font-semibold transition-all shadow-lg shadow-emerald-500/20 dark:shadow-emerald-400/10 border border-emerald-50 dark:border-[#2a2c2a] relative group">
                        <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-r-full shadow-[0_0_10px_rgba(16,185,129,0.8)]"></div>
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

            {/* Main content */}
            <main className="flex-1 overflow-y-auto pb-24 md:pb-0">
                <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-10 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    
                    <header>
                        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white mb-2">
                            {t('settings')}
                        </h1>
                        <p className="text-zinc-500 dark:text-zinc-400 font-medium text-sm">
                            {t('settingsDescription')}
                        </p>
                    </header>

                    <div className="grid gap-8">
                        {/* Appearance Section */}
                        <section className="space-y-4">
                            <div className="flex items-center gap-3 px-2">
                                <div className="p-2 bg-emerald-500/10 rounded-lg">
                                    <Monitor className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <h2 className="text-lg font-semibold text-zinc-900 dark:text-white tracking-tight">{t('appearance')}</h2>
                            </div>

                            <div className="bg-white dark:bg-[#141614] border border-zinc-100 dark:border-[#1f211f] rounded-3xl overflow-hidden shadow-sm">
                                {/* Theme Option */}
                                <div className="p-6 flex items-center justify-between border-b border-zinc-50 dark:border-[#1f211f]">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl">
                                            {theme === 'dark' ? <Moon className="w-6 h-6 text-amber-400" /> : <Sun className="w-6 h-6 text-emerald-500" />}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-zinc-900 dark:text-white">{t('theme')}</p>
                                            <p className="text-sm text-zinc-500 dark:text-zinc-400">{theme === 'dark' ? t('darkMode') : t('lightMode')}</p>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={toggleTheme}
                                        className="px-6 py-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-white rounded-xl font-semibold transition-all active:scale-95"
                                    >
                                        Switch
                                    </button>
                                </div>

                                {/* Language Option */}
                                <div className="p-6">
                                    <div className="flex items-center gap-4 mb-6">
                                        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl">
                                            <Globe className="w-6 h-6 text-blue-500" />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-zinc-900 dark:text-white">{t('language')}</p>
                                            <p className="text-sm text-zinc-500 dark:text-zinc-400">{t('selectLanguage')}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <button 
                                            onClick={() => setLanguage('en')}
                                            className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${language === 'en' ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600' : 'border-zinc-100 dark:border-[#1f211f] hover:border-zinc-200 dark:hover:border-zinc-800'}`}
                                        >
                                            <span className="font-semibold">{t('english')}</span>
                                            {language === 'en' && <Check className="w-5 h-5" />}
                                        </button>
                                        <button 
                                            onClick={() => setLanguage('ur')}
                                            className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${language === 'ur' ? 'border-emerald-500 bg-emerald-500/5 text-emerald-600 font-urdu' : 'border-zinc-100 dark:border-[#1f211f] hover:border-zinc-200 dark:hover:border-zinc-800'}`}
                                        >
                                            <span className="font-semibold">{t('urdu')}</span>
                                            {language === 'ur' && <Check className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Account Section */}
                        <section className="space-y-4">
                            <div className="flex items-center gap-3 px-2">
                                <div className="p-2 bg-blue-500/10 rounded-lg">
                                    <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                </div>
                                <h2 className="text-lg font-semibold text-zinc-900 dark:text-white tracking-tight">{t('accountSettings')}</h2>
                            </div>

                            <div className="bg-white dark:bg-[#141614] border border-zinc-100 dark:border-[#1f211f] rounded-3xl p-6 shadow-sm">
                                <div className="flex items-center gap-6">
                                    <div className="w-20 h-20 bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-800 dark:to-zinc-900 rounded-3xl flex items-center justify-center text-3xl font-semibold text-zinc-400">
                                        {user?.email?.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">{profile?.full_name || 'User'}</h3>
                                        <p className="text-sm text-zinc-500 dark:text-zinc-400">{user?.email}</p>
                                        <p className="text-[10px] uppercase tracking-widest font-bold text-emerald-600 dark:text-emerald-400 mt-1">{t('personalAccount')}</p>
                                    </div>
                                    <button className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                                        <ChevronRight className="w-6 h-6" />
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>

                    <footer className="pt-10 border-t border-zinc-100 dark:border-[#1f211f]">
                        <p className="text-center text-sm text-zinc-400 dark:text-zinc-600">
                            Spender v1.2.0 • Build 2026.03.19
                        </p>
                    </footer>
                </div>
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#141614]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-[#1f211f] flex justify-around items-center px-2 py-3 z-50 safe-area-pb shadow-[0_-10px_30px_rgba(0,0,0,0.05)] dark:shadow-none">
                <a href="/dashboard" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400">
                    <LayoutDashboard className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('dashboard')}</span>
                </a>
                <a href="/categories" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400">
                    <Tags className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('categories')}</span>
                </a>
                <a href="/voice-assistant" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400">
                    <BrainCircuit className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('aiAssistant')}</span>
                </a>
                <a href="/settings" className="flex flex-col items-center gap-1.5 p-2 text-emerald-600 dark:text-emerald-400">
                    <Settings className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('settings')}</span>
                </a>
            </nav>
        </div>
    );
}
