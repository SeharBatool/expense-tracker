"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useRouter } from "next/navigation";
import { useTheme } from "../components/ThemeProvider";
import { useLanguage } from "../components/LanguageContext";
import SubscribeButton from "../components/SubscribeButton";
import {
    LayoutDashboard,
    Wallet,
    Tags,
    Plus,
    LogOut,
    Trash2,
    Pencil,
    X,
    AlertCircle,
    Sun,
    Moon,
    BrainCircuit,
    Settings
} from "lucide-react";

export default function CategoriesPage() {
    const router = useRouter();
    const { theme, toggleTheme } = useTheme();
    const { t } = useLanguage();
    const [categories, setCategories] = useState<any[]>([]);
    const [name, setName] = useState("");
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [error, setError] = useState("");

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/";
    };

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

    const fetchCategories = async () => {
        if (!user?.id) return;
        const { data } = await supabase
            .from("categories")
            .select("*")
            .eq("user_id", user.id)
            .order("id", { ascending: true });
        setCategories(data || []);
    };

    useEffect(() => {
        if (user?.id) fetchCategories();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const handleEdit = (category: any) => {
        setEditingId(category.id);
        setName(category.name);
        setError("");
    };

    const cancelEdit = () => {
        setEditingId(null);
        setName("");
        setError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setError(t('categoryRequired'));
            return;
        }
        // Check for duplicate (excluding the current category being edited)
        const duplicate = categories.find(
            (c) => c.name.toLowerCase() === name.trim().toLowerCase() && c.id !== editingId
        );
        if (duplicate) {
            setError(t('categoryExists'));
            return;
        }
        setError("");

        if (editingId) {
            // Update
            await supabase
                .from("categories")
                .update({ name: name.trim() })
                .eq("id", editingId);
        } else {
            // Insert
            await supabase.from("categories").insert([
                {
                    name: name.trim(),
                    user_id: user.id,
                },
            ]);
        }

        setName("");
        setEditingId(null);
        fetchCategories();
    };

    const deleteCategory = async (id: number) => {
        await supabase.from("categories").delete().eq("id", id);
        fetchCategories();
    };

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
                    <a href="/categories" className="flex items-center gap-4 px-4 py-3.5 bg-white dark:bg-[#1c1e1c] text-emerald-600 dark:text-emerald-400 rounded-2xl font-semibold transition-all shadow-md shadow-emerald-100/50 dark:shadow-none border border-emerald-50 dark:border-[#2a2c2a] relative group">
                        <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-r-full"></div>
                        <Tags className="w-5 h-5 ml-1" />
                        {t('categories')}
                    </a>
                    <a href="/voice-assistant" className="flex items-center gap-4 px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-[#1c1e1c] hover:text-emerald-600 dark:hover:text-emerald-400 rounded-2xl font-semibold transition-all group">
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

            {/* Main content */}
            <main className="flex-1 overflow-y-auto pb-24 md:pb-0">
                <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-10 space-y-8">

                    {/* Mobile Only Header */}
                    <header className="md:hidden flex items-center justify-between bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl p-4 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-lg mb-6">
                        <div className="flex items-center gap-2">
                            <div className="bg-emerald-600 p-2 rounded-xl">
                                <Wallet className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-bold tracking-tighter dark:text-white">Spender<span className="text-emerald-500">.</span></span>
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
                                onClick={handleLogout}
                                className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-500/20 active:scale-95 transition-all"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        </div>
                    </header>

                    {/* Desktop Header */}
                    <header>
                        <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 dark:text-white mb-1">{t('manageCategories')}</h1>
                        <p className="text-zinc-500 dark:text-zinc-400">{t('categoriesSubtitle')}</p>
                    </header>

                    {/* Add Category Card */}
                    <div className="bg-white dark:bg-[#141614] p-4 sm:p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 dark:bg-emerald-950/20 rounded-bl-full -z-10"></div>
                        <div className="mb-5 flex items-center gap-3">
                            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl">
                                <Tags className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-zinc-900 dark:text-white tracking-tight">
                                    {editingId ? t('updateCategory') : t('addCategory')}
                                </h2>
                                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                    {editingId ? t('changeName') : t('categoriesInfo')}
                                </p>
                            </div>
                        </div>
                        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
                            <div className="flex-1">
                                <input
                                    value={name}
                                    onChange={(e) => { setName(e.target.value); setError(""); }}
                                    className={`w-full px-4 py-3 bg-zinc-50 dark:bg-[#0c0d0c] border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 ${error ? 'border-rose-400' : 'border-zinc-200 dark:border-[#1f211f]'}`}
                                    placeholder={t('categoryPlaceholder')}
                                />
                                {error && <p className="mt-1.5 text-xs font-semibold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
                            </div>
                            <div className="flex gap-2">
                                {editingId && (
                                    <button
                                        type="button"
                                        onClick={cancelEdit}
                                        className="flex items-center gap-2 px-4 py-3 bg-zinc-100 dark:bg-[#1c1e1c] hover:bg-zinc-200 dark:hover:bg-[#2a2c2a] text-zinc-600 dark:text-zinc-300 rounded-xl font-semibold text-sm transition-all shadow-sm border border-zinc-200 dark:border-[#1f211f]"
                                    >
                                        <X className="w-4 h-4" /> {t('cancel')}
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/40 hover:-translate-y-0.5 active:translate-y-0 shrink-0"
                                >
                                    {editingId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                    {editingId ? t('edit') : t('addCategory')}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Categories List */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white tracking-tight">{t('yourCategories')}</h2>
                            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1.5 rounded-lg border border-emerald-100/50 dark:border-emerald-500/20">{categories.length} {t('categories').toLowerCase()}</span>
                        </div>

                        {categories.length === 0 ? (
                            <div className="bg-white dark:bg-[#141614] rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none px-4 sm:px-6 py-12 text-center">
                                <div className="flex flex-col items-center gap-3">
                                    <div className="w-14 h-14 bg-zinc-50 dark:bg-[#1c1e1c] rounded-full flex items-center justify-center">
                                        <Tags className="w-7 h-7 text-zinc-300 dark:text-zinc-700" />
                                    </div>
                                    <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium">{t('noCategories')}</p>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white dark:bg-[#141614] rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none overflow-hidden">
                                <div className="divide-y divide-zinc-100 dark:divide-[#1f211f]">
                                    {categories.map((c) => (
                                        <div key={c.id} className="flex items-center justify-between px-5 py-4 hover:bg-zinc-50/80 dark:hover:bg-[#1c1e1c] transition-all group">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
                                                    <Tags className="w-4 h-4" />
                                                </div>
                                                <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">{c.name}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => handleEdit(c)}
                                                    className={`p-2 rounded-lg transition-all ${editingId === c.id ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' : 'text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/10'}`}
                                                    title={t('edit')}
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => deleteCategory(c.id)}
                                                    className="p-2 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-all"
                                                    title={t('delete')}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#141614]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-[#1f211f] flex justify-around items-center px-2 py-3 z-50 safe-area-pb shadow-[0_-10px_30px_rgba(0,0,0,0.05)] dark:shadow-none">
                <a href="/dashboard" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    <LayoutDashboard className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('dashboard')}</span>
                </a>
                <a href="/categories" className="flex flex-col items-center gap-1.5 p-2 text-emerald-600 dark:text-emerald-400">
                    <Tags className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('categories')}</span>
                </a>
                <a href="/voice-assistant" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    <BrainCircuit className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('aiAssistant')}</span>
                </a>
                <a href="/settings" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    <Settings className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('settings')}</span>
                </a>
            </nav>
        </div>
    );
}
