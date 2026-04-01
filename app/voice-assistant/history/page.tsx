"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "../../lib/supabase";
import { useRouter } from "next/navigation";
import {
    LayoutDashboard,
    Tags,
    BrainCircuit,
    ArrowLeft,
    Trash2,
    TrendingUp,
    TrendingDown,
    Calendar,
    Banknote,
    Sparkles,
    ChevronDown,
    ChevronUp,
    Clock,
    Package,
    ChevronRight,
    ChevronLeft as ChevronLeftIcon,
    Filter,
    Download,
    FileText,
    X,
    MessageSquare,
    Info,
    ArrowUpRight,
    ArrowDownRight,
    Search,
    LayoutGrid,
    Sun,
    Moon,
    LogOut,
    Wallet,
    History,
    Settings as SettingsIcon
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";
import { useLanguage } from "../../components/LanguageContext";
import { useTheme } from "../../components/ThemeProvider";
import SubscribeButton from "../../components/SubscribeButton";

const SESSIONS_PER_PAGE = 10;

// Helper to handle potential UTC/Local discrepancy from Supabase
const parseDate = (dateStr: string) => {
    if (!dateStr) return new Date();

    // Normalize date string (Supabase might return '2026-03-12 18:40:00' or ISO)
    let isoStr = dateStr.replace(' ', 'T');

    // If it doesn't have a 'Z' or a offset like '+05', it's likely raw UTC from DB
    // We MUST append 'Z' to tell the browser this is UTC, not local time.
    const hasTimezone = isoStr.includes('Z') || isoStr.includes('+') || (isoStr.split('-').length > 3);

    if (!hasTimezone) {
        isoStr += 'Z';
    }

    return new Date(isoStr);
};

export default function VoiceHistory() {
    const router = useRouter();
    const { theme, toggleTheme } = useTheme();
    const { t } = useLanguage();
    const [profile, setProfile] = useState<any>(null);
    const [sessions, setSessions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalSessions, setTotalSessions] = useState(0);
    const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
    const [sessionTransactions, setSessionTransactions] = useState<Record<string, any[]>>({});

    // Filter states
    const [filterMonth, setFilterMonth] = useState<string>("");
    const [filterYear, setFilterYear] = useState<string>(new Date().getFullYear().toString());
    const [filterDate, setFilterDate] = useState<string>("");

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/";
    };

    const fetchInitialData = useCallback(async (uid: string) => {
        setLoading(true);

        const from = (currentPage - 1) * SESSIONS_PER_PAGE;
        const to = from + SESSIONS_PER_PAGE - 1;

        let sessionQuery = supabase
            .from("voice_sessions")
            .select("*", { count: "exact" })
            .eq("user_id", uid)
            .order("created_at", { ascending: false });

        if (filterDate) {
            sessionQuery = sessionQuery
                .gte("created_at", `${filterDate}T00:00:00`)
                .lte("created_at", `${filterDate}T23:59:59`);
        } else if (filterYear) {
            if (filterMonth) {
                const startDate = new Date(parseInt(filterYear), parseInt(filterMonth) - 1, 1).toISOString();
                const endDate = new Date(parseInt(filterYear), parseInt(filterMonth), 0, 23, 59, 59).toISOString();
                sessionQuery = sessionQuery.gte("created_at", startDate).lte("created_at", endDate);
            } else {
                sessionQuery = sessionQuery
                    .gte("created_at", `${filterYear}-01-01T00:00:00`)
                    .lte("created_at", `${filterYear}-12-31T23:59:59`);
            }
        }

        const { data: sessionData, error: sessionError, count } = await sessionQuery.range(from, to);

        if (sessionError) {
            toast.error("Failed to load history.");
            setLoading(false);
            return;
        }

        if (sessionData) {
            setTotalSessions(count || 0);
            const sessionIds = sessionData.map(s => s.id);
            const { data: transData, error: transError } = await supabase
                .from("voice_transactions")
                .select("session_id, type, amount")
                .in("session_id", sessionIds);

            if (!transError && transData) {
                const enrichedSessions = sessionData.map(s => {
                    const sessionTrans = transData.filter(t => t.session_id === s.id);
                    const income = sessionTrans.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
                    const expense = sessionTrans.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
                    return {
                        ...s,
                        totalIncome: income,
                        totalExpense: expense,
                        itemCount: sessionTrans.length
                    };
                });
                setSessions(enrichedSessions);
            } else {
                setSessions(sessionData.map(s => ({ ...s, totalIncome: 0, totalExpense: 0, itemCount: 0 })));
            }
        }
        setLoading(false);
    }, [currentPage, filterMonth, filterYear, filterDate]);

    useEffect(() => {
        const checkAuth = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push("/");
                return;
            }
            setUserId(session.user.id);

            const { data: profileData } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", session.user.id)
                .single();
            setProfile(profileData);

            fetchInitialData(session.user.id);
        };
        checkAuth();
    }, [fetchInitialData, router]);

    const toggleSession = async (sessionId: string) => {
        if (expandedSessionId === sessionId) {
            setExpandedSessionId(null);
            return;
        }
        setExpandedSessionId(sessionId);
        if (!sessionTransactions[sessionId]) {
            const { data, error } = await supabase
                .from("voice_transactions")
                .select("*")
                .eq("session_id", sessionId)
                .order("created_at", { ascending: true });
            if (!error && data) {
                setSessionTransactions(prev => ({ ...prev, [sessionId]: data }));
            }
        }
    };

    const handleDeleteSession = async (sessionId: string) => {
        if (!userId) {
            toast.error("Auth session expired. Please refresh.");
            return;
        }

        const deleteToast = toast.loading("Deleting transmission...");
        try {
            console.log(`[Delete] Calling API for session: ${sessionId}, user: ${userId}`);
            
            const response = await fetch("/api/voice-history/delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ sessionId, userId })
            });

            const result = await response.json();

            if (!response.ok || result.error) {
                console.error("[Delete] API Error:", result.error);
                throw new Error(result.error || "Failed to delete");
            }

            if (!result.deleted) {
                console.warn("[Delete] No rows were affected in the database. Session may not exist or User ID mismatch.", result);
                toast.error("Database sync issue. Refreshing list...", { id: deleteToast });
                // Re-fetch to be sure
                fetchInitialData(userId);
                return;
            }

            console.log(`[Delete] Successfully deleted session ${sessionId}. Affected rows:`, result.sessionCount);
            setSessions(prev => prev.filter(s => s.id !== sessionId));
            toast.success("Log permanently deleted.", { id: deleteToast });
        } catch (err: any) {
            console.error("Delete error details:", err);
            toast.error("Failed to delete from database.", { id: deleteToast });
        }
    };

    const downloadCSV = async () => {
        if (!userId) return;
        const processingToast = toast.loading("Configuring export...");
        let query = supabase.from("voice_transactions").select("*, voice_sessions!inner(*)").eq("user_id", userId);
        if (filterDate) query = query.gte("created_at", `${filterDate}T00:00:00`).lte("created_at", `${filterDate}T23:59:59`);
        else if (filterYear) {
            if (filterMonth) {
                const startDate = new Date(parseInt(filterYear), parseInt(filterMonth) - 1, 1).toISOString();
                const endDate = new Date(parseInt(filterYear), parseInt(filterMonth), 0, 23, 59, 59).toISOString();
                query = query.gte("created_at", startDate).lte("created_at", endDate);
            } else {
                query = query.gte("created_at", `${filterYear}-01-01T00:00:00`).lte("created_at", `${filterYear}-12-31T23:59:59`);
            }
        }
        const { data, error } = await query.order("created_at", { ascending: false });
        if (error || !data) { toast.error("Export failed.", { id: processingToast }); return; }
        const headers = ["Session Date", "Type", "Title", "Category", "Amount", "Original Text"];
        const rows = data.map(t => [parseDate(t.created_at).toLocaleString(), t.type, t.title, t.category, t.amount, `"${t.voice_sessions?.original_text?.replace(/"/g, '""')}"`]);
        const csvContent = [headers, ...rows].map(r => r.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url; link.download = `Spending_Voice_Log_${new Date().toISOString().split('T')[0]}.csv`; link.click();
        toast.success(`Exported ${data.length} entries.`, { id: processingToast });
    };

    const downloadPDF = async () => {
        if (!userId) return;
        const processingToast = toast.loading("Synthesizing High-Fidelity PDF...");

        try {
            const { default: jsPDF } = await import("jspdf");
            const { default: html2canvas } = await import("html2canvas");

            let query = supabase.from("voice_transactions").select("*, voice_sessions!inner(*)").eq("user_id", userId);
            if (filterDate) query = query.gte("created_at", `${filterDate}T00:00:00`).lte("created_at", `${filterDate}T23:59:59`);
            else if (filterYear) {
                if (filterMonth) {
                    const startDate = new Date(parseInt(filterYear), parseInt(filterMonth) - 1, 1).toISOString();
                    const endDate = new Date(parseInt(filterYear), parseInt(filterMonth), 0, 23, 59, 59).toISOString();
                    query = query.gte("created_at", startDate).lte("created_at", endDate);
                } else {
                    query = query.gte("created_at", `${filterYear}-01-01T00:00:00`).lte("created_at", `${filterYear}-12-31T23:59:59`);
                }
            }

            const { data, error } = await query.order("created_at", { ascending: false });
            if (error || !data) { toast.error("Synthesis failed.", { id: processingToast }); return; }

            // Create a hidden container for PDF rendering
            const container = document.createElement("div");
            container.style.position = "absolute";
            container.style.left = "-9999px";
            container.style.top = "0";
            container.style.width = "800px"; // A4-ish width
            container.style.padding = "40px";
            container.style.background = "#ffffff";
            container.style.color = "#18181b";
            container.style.fontFamily = "'Inter', sans-serif";
            container.dir = "ltr";

            const totalIncome = data.filter(t => t.type === 'income').reduce((sum, t) => sum + Number(t.amount), 0);
            const totalExpense = data.filter(t => t.type === 'expense').reduce((sum, t) => sum + Number(t.amount), 0);
            const net = totalIncome - totalExpense;

            container.innerHTML = `
                <div style="margin-bottom: 40px; border-bottom: 2px solid #10b981; padding-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end;">
                    <div>
                        <h1 style="margin: 0; font-weight: 900; font-size: 32px; color: #10b981; letter-spacing: -1px;">Spender Voice Archive</h1>
                        <p style="margin: 5px 0 0 0; color: #71717a; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px;">Financial Intelligence Report</p>
                    </div>
                    <div style="text-align: right; color: #71717a; font-size: 10px; font-weight: 600;">
                        Generated: ${new Date().toLocaleString()}
                    </div>
                </div>

                <div style="display: grid; grid-template-cols: 1fr 1fr 1fr; gap: 20px; margin-bottom: 40px; background: #f8fafc; padding: 25px; border-radius: 20px; border: 1px solid #f1f5f9;">
                    <div>
                        <p style="margin: 0; color: #10b981; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px;">Total Inflow</p>
                        <p style="margin: 5px 0 0 0; font-size: 20px; font-weight: 900;">Rs ${totalIncome.toLocaleString()}</p>
                    </div>
                    <div>
                         <p style="margin: 0; color: #f43f5e; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px;">Total Outflow</p>
                        <p style="margin: 5px 0 0 0; font-size: 20px; font-weight: 900;">Rs ${totalExpense.toLocaleString()}</p>
                    </div>
                    <div>
                         <p style="margin: 0; color: #64748b; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px;">Net Segment</p>
                        <p style="margin: 5px 0 0 0; font-size: 20px; font-weight: 900; color: ${net >= 0 ? '#10b981' : '#f43f5e'}">Rs ${net.toLocaleString()}</p>
                    </div>
                </div>

                <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                    <thead>
                        <tr style="background: #10b981; color: white;">
                            <th style="padding: 12px 15px; text-align: left; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Date</th>
                            <th style="padding: 12px 15px; text-align: left; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Type</th>
                            <th style="padding: 12px 15px; text-align: left; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Segment Description</th>
                            <th style="padding: 12px 15px; text-align: left; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Category</th>
                            <th style="padding: 12px 15px; text-align: right; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Volume</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.map((t, idx) => `
                            <tr style="border-bottom: 1px solid #f1f5f9; background: ${idx % 2 === 0 ? '#ffffff' : '#fafafa'}">
                                <td style="padding: 12px 15px; font-size: 11px; font-weight: 600; color: #71717a;">${parseDate(t.created_at).toLocaleDateString()}</td>
                                <td style="padding: 12px 15px; font-size: 9px; font-weight: 900; color: ${t.type === 'income' ? '#10b981' : '#f43f5e'}; text-transform: uppercase;">${t.type}</td>
                                <td style="padding: 12px 15px; font-size: 12px; font-weight: 700; color: #18181b;" dir="auto">${t.title}</td>
                                <td style="padding: 12px 15px; font-size: 10px; font-weight: 600; color: #71717a; text-transform: uppercase;">${t.category}</td>
                                <td style="padding: 12px 15px; font-size: 12px; font-weight: 900; text-align: right; color: #18181b;">Rs ${Number(t.amount).toLocaleString()}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div style="margin-top: 50px; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 20px;">
                    <p style="margin: 0; color: #cbd5e1; font-size: 8px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px;">Elite Financial Intelligence • Verified by Spender AI</p>
                </div>
            `;

            document.body.appendChild(container);

            const canvas = await html2canvas(container, {
                scale: 2, // High DPI
                useCORS: true,
                logging: false,
                backgroundColor: "#ffffff"
            });

            const imgData = canvas.toDataURL("image/png");
            const pdf = new jsPDF("p", "mm", "a4");
            const imgWidth = 210; // A4 width
            const pageHeight = 297; // A4 height
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            let heightLeft = imgHeight;
            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`Voice_History_Analysis_${new Date().toISOString().split('T')[0]}.pdf`);
            document.body.removeChild(container);

            toast.success(`High-Fidelity PDF Synthesized.`, { id: processingToast });
        } catch (err) {
            console.error(err);
            toast.error("Process error. Please refresh.", { id: processingToast });
        }
    };

    const currentYear = new Date().getFullYear();
    const yearOptions = Array.from({ length: 5 }, (_, i) => (currentYear - i).toString());
    const monthNames = [
        { value: "", label: "Complete Year" },
        { value: "1", label: "January" }, { value: "2", label: "February" }, { value: "3", label: "March" },
        { value: "4", label: "April" }, { value: "5", label: "May" }, { value: "6", label: "June" },
        { value: "7", label: "July" }, { value: "8", label: "August" }, { value: "9", label: "September" },
        { value: "10", label: "October" }, { value: "11", label: "November" }, { value: "12", label: "December" },
    ];
    const totalPages = Math.ceil(totalSessions / SESSIONS_PER_PAGE);

    return (
        <div className="h-screen flex bg-[#F8F9FA] dark:bg-[#080808] text-zinc-900 dark:text-zinc-100 font-sans transition-all duration-500 overflow-hidden relative max-w-full">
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
                    <a href="/voice-assistant" className="flex items-center gap-4 px-4 py-3.5 bg-white dark:bg-[#1c1e1c] text-emerald-600 dark:text-emerald-400 rounded-2xl font-semibold transition-all shadow-md shadow-emerald-100/50 dark:shadow-none border border-emerald-50 dark:border-[#2a2c2a] relative group">
                        <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-r-full"></div>
                        <BrainCircuit className="w-5 h-5 ml-1" />
                        {t('aiAssistant')}
                    </a>
                    <a href="/settings" className="flex items-center gap-4 px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:bg-white dark:hover:bg-[#1c1e1c] hover:text-emerald-600 dark:hover:text-emerald-400 rounded-2xl font-semibold transition-all group">
                        <SettingsIcon className="w-5 h-5 ml-1" />
                        {t('settings')}
                    </a>
                </nav>

                <div className="p-6">
                    {userId && profile && !['active', 'trialing'].includes(profile.subscription_status) && (
                        <div className="mb-6 px-2">
                            <SubscribeButton userId={userId} />
                        </div>
                    )}

                    <button onClick={handleLogout} className="flex items-center justify-center gap-3 w-full px-4 py-3.5 text-zinc-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-2xl font-semibold transition-all group">
                        <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        {t('logout')}
                    </button>
                </div>
            </aside>
            {/* Main content */}
            <main className="flex-1 overflow-y-auto overflow-x-hidden pb-24 md:pb-0 relative min-w-0">
                <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-10 space-y-8 relative overflow-hidden">
                    {/* Elegant Background Glows */}
                    <div className="absolute top-[-15%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/5 blur-[160px] rounded-full pointer-events-none"></div>
                    <div className="absolute bottom-[-15%] right-[-10%] w-[50%] h-[50%] bg-emerald-500/5 blur-[160px] rounded-full pointer-events-none"></div>
                    {/* Header Section */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
                        <div className="flex-1 flex flex-col gap-2">
                            <h1 className="text-3xl sm:text-4xl font-bold text-zinc-900 dark:text-white tracking-[-0.05em] leading-tight flex flex-wrap items-center gap-3">
                                {t('voiceHistory')} <History className="w-6 h-6 text-emerald-500 opacity-50" />
                            </h1>
                            <p className="text-zinc-500 dark:text-zinc-400 font-medium text-base mt-2 tracking-tight opacity-70">
                                {t('voiceHistorySubtitle')}
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto overflow-hidden">
                            <button
                                onClick={downloadCSV}
                                className="flex-1 md:flex-none group flex items-center justify-center gap-2.5 px-5 py-3.5 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white rounded-xl font-bold text-[10px] shadow-lg border border-zinc-100 dark:border-white/5 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:scale-[1.02] active:scale-95 transition-all uppercase tracking-[0.2em]"
                            >
                                <Download className="w-3.5 h-3.5" />
                                {t('dataset')}
                            </button>
                            <button
                                onClick={downloadPDF}
                                className="flex-1 md:flex-none group flex items-center justify-center gap-2.5 px-6 py-3.5 bg-emerald-600 dark:bg-emerald-500 text-white rounded-xl font-bold text-[10px] shadow-xl shadow-emerald-500/20 hover:bg-emerald-700 dark:hover:bg-emerald-400 hover:scale-[1.02] active:scale-95 transition-all h-fit uppercase tracking-[0.2em] border border-emerald-400/20"
                            >
                                <FileText className="w-3.5 h-3.5" />
                                {t('savePDF')}
                            </button>
                        </div>
                    </div>

                {/* Glassmorphic Command Bar */}
                <div className="bg-white/20 dark:bg-zinc-900/20 backdrop-blur-3xl rounded-[2rem] border border-zinc-100 dark:border-white/5 shadow-xl shadow-zinc-200/5 p-1.5 sm:p-2 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-150 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 via-transparent to-transparent pointer-events-none"></div>
                    <div className="flex flex-col sm:flex-row lg:flex-row items-stretch lg:items-center gap-3 relative z-10 w-full overflow-hidden">
                        <div className="px-5 py-2.5 flex items-center gap-2.5 text-[8px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.4em] flex-shrink-0">
                            <Filter className="w-3 h-3" /> {t('search')}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-1 md:grid-cols-3 gap-3 flex-grow min-w-0">
                            <div className="relative group">
                                <select
                                    value={filterYear}
                                    onChange={(e) => { setFilterYear(e.target.value); setCurrentPage(1); }}
                                    className="w-full appearance-none bg-white/40 dark:bg-white/5 border border-transparent dark:border-white/5 py-3 px-5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-800 focus:ring-1 focus:ring-emerald-500/10 outline-none transition-all cursor-pointer"
                                >
                                    <option value="">{t('anyEra')}</option>
                                    {yearOptions.map(y => <option key={y} value={y}>{y} {t('temporalData').toUpperCase()}</option>)}
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-400 pointer-events-none group-hover:text-emerald-500 transition-colors" />
                            </div>
                            <div className="relative group">
                                <select
                                    value={filterMonth}
                                    onChange={(e) => { setFilterMonth(e.target.value); setCurrentPage(1); }}
                                    className="w-full appearance-none bg-white/40 dark:bg-white/5 border border-transparent dark:border-white/5 py-3 px-5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-800 focus:ring-1 focus:ring-emerald-500/10 outline-none transition-all cursor-pointer"
                                >
                                    {monthNames.map(m => <option key={m.value} value={m.value}>{m.label.toUpperCase()}</option>)}
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-400 pointer-events-none group-hover:text-emerald-500 transition-colors" />
                            </div>
                            <div className="relative group">
                                <input
                                    type="date"
                                    value={filterDate}
                                    onChange={(e) => { setFilterDate(e.target.value); setCurrentPage(1); }}
                                    className="w-full bg-white/40 dark:bg-white/5 border border-transparent dark:border-white/5 py-2.5 px-5 rounded-xl text-[10px] font-bold text-zinc-900 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-800 focus:ring-1 focus:ring-emerald-500/10 outline-none transition-all cursor-pointer"
                                    style={{ colorScheme: theme === 'dark' ? 'dark' : 'light' }}
                                />
                            </div>
                        </div>
                        {(filterDate || filterMonth !== "" || (filterYear !== "" && filterYear !== new Date().getFullYear().toString())) && (
                            <button
                                onClick={() => { setFilterDate(""); setFilterMonth(""); setFilterYear(new Date().getFullYear().toString()); setCurrentPage(1); }}
                                className="p-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl hover:bg-emerald-600 dark:hover:bg-emerald-400 transition-all flex items-center justify-center shadow-lg"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Session Feed */}
                <div className="space-y-6">
                    {loading ? (
                        <div className="bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl rounded-[2.5rem] border border-zinc-100 dark:border-white/5 p-24 text-center animate-pulse relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/5 to-transparent"></div>
                            <div className="w-12 h-12 bg-emerald-500/10 rounded-full mx-auto mb-4 flex items-center justify-center relative z-10">
                                <Sparkles className="w-6 h-6 text-emerald-500 opacity-40 animate-spin-slow" />
                            </div>
                            <p className="text-zinc-400 font-bold uppercase tracking-[0.6em] text-[8px] relative z-10">{t('analyzingTemporal')}</p>
                        </div>
                    ) : sessions.length === 0 ? (
                        <div className="bg-white/40 dark:bg-zinc-900/40 backdrop-blur-xl rounded-[2.5rem] border border-zinc-100 dark:border-white/5 p-20 text-center">
                            <div className="w-16 h-16 bg-zinc-50/50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner border border-zinc-100 dark:border-white/5">
                                <Search className="w-8 h-8 text-zinc-200 dark:text-zinc-800" />
                            </div>
                             <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2 tracking-tighter">{t('noSessions')}</h3>
                            <p className="text-zinc-500 dark:text-zinc-400 font-medium max-w-sm mx-auto text-base leading-relaxed opacity-60">{t('noSessionsSubtitle')}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {sessions.map((session, index) => (
                                <div
                                    key={session.id}
                                    className={`group bg-white dark:bg-zinc-900/40 backdrop-blur-2xl rounded-[1.75rem] border transition-all duration-700 overflow-hidden relative ${expandedSessionId === session.id ? 'border-emerald-500/30 shadow-2xl shadow-emerald-500/5 ring-1 ring-emerald-500/5' : 'border-zinc-100 dark:border-white/5 shadow-xl hover:border-emerald-500/10'}`}
                                    style={{ animationDelay: `${index * 50}ms` }}
                                >
                                    {/* Glass reflection */}
                                    <div className="absolute top-0 right-0 w-[20%] h-[100%] bg-gradient-to-l from-white/10 dark:from-emerald-500/5 to-transparent pointer-events-none"></div>

                                    <div
                                        onClick={() => toggleSession(session.id)}
                                        className="p-6 sm:p-7 cursor-pointer flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 relative z-10"
                                    >
                                        <div className="flex items-center gap-6 min-w-0">
                                            <div className="relative flex-shrink-0">
                                                <div className={`w-14 h-14 flex items-center justify-center bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-white/10 rounded-2xl transition-all duration-700 ${expandedSessionId === session.id ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-lg' : 'text-zinc-300 group-hover:text-emerald-500 transition-all'}`}>
                                                    <Clock className="w-6 h-6" strokeWidth={1.5} />
                                                </div>
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 mb-1 font-bold text-[9px] tracking-[0.2em] uppercase">
                                                    <span className="text-emerald-500">{parseDate(session.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                                                    <span className="w-1 h-1 bg-zinc-200 dark:bg-zinc-700 rounded-full"></span>
                                                    <span className="text-zinc-400">{parseDate(session.created_at).getFullYear()}</span>
                                                </div>
                                                <p className="text-xl font-bold text-zinc-900 dark:text-white tracking-[-0.03em] tabular-nums whitespace-nowrap">
                                                    {parseDate(session.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                                                </p>
                                            </div>

                                        </div>
                                         <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-10 px-5 py-4 rounded-2xl bg-zinc-50/50 dark:bg-white/5 border border-zinc-100 dark:border-white/5 flex-grow max-w-full lg:max-w-xl overflow-hidden min-w-0">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[8px] font-bold text-emerald-500 uppercase tracking-[0.2em] opacity-80">{t('income').toUpperCase()}</span>
                                                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">Rs {session.totalIncome.toLocaleString()}</span>
                                            </div>
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[8px] font-bold text-rose-500 uppercase tracking-[0.2em] opacity-80">{t('expense').toUpperCase()}</span>
                                                <span className="text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">Rs {session.totalExpense.toLocaleString()}</span>
                                            </div>
                                            <div className="hidden lg:flex flex-col gap-0.5">
                                                <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-[0.2em]">{t('itemsLabels')}</span>
                                                <div className="flex items-center gap-2 text-lg font-bold text-zinc-900 dark:text-zinc-100">
                                                    {session.itemCount} <Package className="w-4 h-4 text-emerald-500/20" />
                                                </div>
                                            </div>
                                        </div>


                                        <div className="flex items-center gap-3 justify-end">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleDeleteSession(session.id); }}
                                                className="p-3 text-zinc-300 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-2xl transition-all duration-300 opacity-0 group-hover:opacity-100 flex-shrink-0"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                            <div className={`w-11 h-11 flex items-center justify-center rounded-xl transition-all duration-700 ${expandedSessionId === session.id ? 'bg-zinc-900 text-white rotate-180 dark:bg-white dark:text-black shadow-md' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 group-hover:bg-emerald-500 group-hover:text-white'}`}>
                                                <ChevronDown className="w-5 h-5" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Cinematic Detail View */}
                                    {expandedSessionId === session.id && (
                                        <div className="animate-in slide-in-from-top-6 duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] bg-[#0A0A0A] border-t border-white/5 relative">
                                            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent"></div>

                                            <div className="p-8 sm:p-14 lg:p-16 space-y-16">
                                                {/* Obsidian Insight Card */}
                                                <div className="space-y-6">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 bg-emerald-500/10 rounded-lg flex items-center justify-center border border-emerald-500/20">
                                                            <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                                                        </div>
                                                        <span className="text-[8px] font-bold text-emerald-500 uppercase tracking-[0.4em] opacity-80">{t('transmissionData')}</span>
                                                    </div>

                                                    <div className="relative group/quote max-w-3xl">
                                                        <div className="absolute -inset-2 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-[2rem] blur-xl opacity-10 group-hover/quote:opacity-20 transition duration-1000"></div>
                                                        <div className="relative bg-black/40 backdrop-blur-3xl p-10 sm:p-14 rounded-[2rem] border border-white/5 text-center overflow-hidden">
                                                            <p dir="auto" className="text-white/90 font-semibold text-lg sm:text-2xl lg:text-2xl leading-relaxed tracking-tight relative z-10 antialiased italic-safe max-w-2xl mx-auto text-balance">
                                                                "{session.original_text}"
                                                            </p>
                                                        </div>

                                                    </div>
                                                </div>

                                                {/* Intelligence Graph */}
                                                <div className="space-y-12">
                                                    <div className="flex items-center gap-6">                                                         <div className="flex items-center gap-2.5 px-5 py-2 bg-white/5 rounded-full border border-white/5 shadow-xl">
                                                            <LayoutGrid className="w-3 h-3 text-emerald-500" />
                                                            <span className="text-[8px] font-black text-white/40 uppercase tracking-[0.3em]">{t('integratedLedger')}</span>
                                                        </div>

                                                        <div className="flex-grow h-px bg-gradient-to-r from-white/10 to-transparent"></div>
                                                    </div>

                                                    {!sessionTransactions[session.id] ? (                                                         <div className="flex flex-col items-center justify-center py-16 gap-4">
                                                            <div className="w-8 h-8 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                                                            <p className="text-[8px] font-black text-zinc-500 uppercase tracking-[0.3em] animate-pulse">{t('syncingInsights')}</p>
                                                        </div>

                                                    ) : (
                                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 sm:gap-16">
                                                            {/* Inflow Section */}
                                                            <div className="space-y-8">
                                                                <div className="flex items-center justify-between pb-3 border-b border-emerald-500/10">                                                                     <div className="flex items-center gap-3 text-[10px] font-black text-white/80 uppercase tracking-[0.2em]">
                                                                        <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.8)]"></div>
                                                                        {t('verifiedInflow')}
                                                                     </div>
                                                                     <span className="text-[8px] font-black text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/5 uppercase">
                                                                         {sessionTransactions[session.id].filter(t => t.type === 'income').length} {t('historySegment')}
                                                                     </span>

                                                                 </div>

                                                                 <div className="space-y-4">
                                                                     {sessionTransactions[session.id].filter(t => t.type === 'income').length === 0 ? (                                                                         <div className="p-12 border border-white/5 rounded-[1.5rem] text-center bg-white/[0.01]">
                                                                              <TrendingUp className="w-6 h-6 text-white/10 mx-auto mb-3" />
                                                                              <p className="text-zinc-600 text-[8px] font-black uppercase tracking-[0.2em]">{t('noInflow')}</p>
                                                                          </div>
                                                                     ) : (
                                                                         sessionTransactions[session.id].filter(t => t.type === 'income').map(item => (
                                                                             <div key={item.id} className="group/item relative bg-white/[0.02] backdrop-blur-3xl p-6 rounded-[1.5rem] border border-white/5 hover:border-emerald-500/20 transition-all duration-500">
                                                                                 <div className="flex items-center justify-between gap-4">
                                                                                     <div className="flex items-center gap-4">                                                                                         <div className="w-11 h-11 aspect-square bg-emerald-500/5 text-emerald-400 rounded-xl flex-shrink-0 flex items-center justify-center text-base font-black border border-emerald-500/10 group-hover/item:bg-emerald-500 group-hover/item:text-black transition-all duration-500">
                                                                                              {item.title?.charAt(0).toUpperCase() || "I"}
                                                                                          </div>
                                                                                          <div>
                                                                                              <p className="font-bold text-white/90 text-sm tracking-tight mb-0.5">{item.title}</p>
                                                                                              <span className="text-[8px] font-bold text-emerald-500/50 uppercase tracking-widest">{item.category}</span>
                                                                                          </div>
                                                                                      </div>
                                                                                      <div className="text-right">
                                                                                          <p className="font-black text-xl text-emerald-400 tabular-nums tracking-tighter">+Rs {Number(item.amount).toLocaleString()}</p>
                                                                                          <ArrowUpRight className="w-3 h-3 text-emerald-500/30 ml-auto mt-0.5" />
                                                                                      </div>
                                                                                  </div>
                                                                             </div>
                                                                         ))
                                                                     )}
                                                                 </div>
                                                             </div>

                                                             {/* Outflow Section */}
                                                             <div className="space-y-8">
                                                                 <div className="flex items-center justify-between pb-3 border-b border-rose-500/10">                                                                     <div className="flex items-center gap-3 text-[10px] font-black text-white/80 uppercase tracking-[0.2em]">
                                                                        <div className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.8)]"></div>
                                                                        {t('auditedOutflow')}
                                                                     </div>
                                                                     <span className="text-[8px] font-black text-rose-400 px-3 py-1 rounded-full border border-rose-500/20 bg-rose-500/5 uppercase">
                                                                         {sessionTransactions[session.id].filter(t => t.type === 'expense').length} {t('historySegmentPlural')}
                                                                     </span>

                                                                 </div>

                                                                 <div className="space-y-4">
                                                                     {sessionTransactions[session.id].filter(t => t.type === 'expense').length === 0 ? (
                                                                         <div className="p-12 border border-white/5 rounded-[1.5rem] text-center bg-white/[0.01]">
                                                                              <TrendingDown className="w-6 h-6 text-white/10 mx-auto mb-3" />
                                                                              <p className="text-zinc-600 text-[8px] font-black uppercase tracking-[0.2em]">{t('noOutflow')}</p>
                                                                          </div>
                                                                     ) : (
                                                                         sessionTransactions[session.id].filter(t => t.type === 'expense').map(item => (
                                                                             <div key={item.id} className="group/item relative bg-white/[0.02] backdrop-blur-3xl p-6 rounded-[1.5rem] border border-white/5 hover:border-rose-500/20 transition-all duration-500">
                                                                                 <div className="flex items-center justify-between gap-4">
                                                                                     <div className="flex items-center gap-4">                                                                                         <div className="w-11 h-11 aspect-square bg-rose-500/5 text-rose-400 rounded-xl flex-shrink-0 flex items-center justify-center text-base font-black border border-rose-500/10 group-hover/item:bg-rose-500 group-hover/item:text-black transition-all duration-500">
                                                                                              {item.title?.charAt(0).toUpperCase() || "E"}
                                                                                          </div>
                                                                                          <div>
                                                                                              <p className="font-bold text-white/90 text-sm tracking-tight mb-0.5">{item.title}</p>
                                                                                              <span className="text-[8px] font-bold text-rose-500/50 uppercase tracking-widest">{item.category}</span>
                                                                                          </div>
                                                                                      </div>
                                                                                      <div className="text-right">
                                                                                          <p className="font-black text-xl text-rose-400 tabular-nums tracking-tighter">-Rs {Number(item.amount).toLocaleString()}</p>
                                                                                          <ArrowDownRight className="w-3 h-3 text-rose-500/40 ml-auto mt-0.5" />
                                                                                      </div>
                                                                                  </div>
                                                                             </div>
                                                                         ))
                                                                     )}
                                                                 </div>
                                                             </div>
                                                         </div>
                                                     )}
                                                 </div>
                                             </div>
                                             <div className="absolute bottom-0 left-0 w-full h-16 bg-gradient-to-t from-black to-transparent pointer-events-none"></div>
                                         </div>
                                     )}
                                 </div>
                             ))}
                         </div>
                     )}
                 </div>

                 {/* Pagination Controls */}
                 {!loading && totalSessions > SESSIONS_PER_PAGE && (
                     <div className="flex flex-col sm:flex-row items-center justify-between pt-14 pb-10 gap-8 px-4 animate-in fade-in duration-1000">
                         <div className="flex items-center gap-5">
                             <div className="w-12 h-0.5 bg-gradient-to-r from-emerald-500/40 to-transparent rounded-full opacity-30"></div>
                             <p className="text-[9px] font-bold text-zinc-900 dark:text-white uppercase tracking-[0.6em] opacity-40">
                                 {t('historySegment')} {currentPage} <span className="mx-2 opacity-30">{t('ofPage')}</span> {totalPages}
                             </p>
                         </div>

                         <div className="flex gap-3">
                             <button
                                  disabled={currentPage === 1}
                                  onClick={() => { setCurrentPage(prev => prev - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                  className={`flex items-center gap-3 px-8 py-3.5 rounded-xl font-bold text-[9px] uppercase tracking-[0.15em] transition-all duration-500 ${currentPage === 1 ? 'opacity-10 cursor-not-allowed grayscale' : 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white border border-zinc-100 dark:border-white/5 shadow-xl hover:-translate-x-1 active:scale-95'}`}
                              >
                                  <ChevronLeftIcon className="w-3.5 h-3.5" /> {t('prev')}
                              </button>
                             <button
                                  disabled={currentPage === totalPages}
                                  onClick={() => { setCurrentPage(prev => prev + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                  className={`flex items-center gap-3 px-10 py-3.5 rounded-xl font-bold text-[9px] uppercase tracking-[0.15em] transition-all duration-500 shadow-2xl ${currentPage === totalPages ? 'opacity-10 cursor-not-allowed grayscale' : 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:translate-x-1 active:scale-95 shadow-zinc-900/10'}`}
                              >
                                  {t('next')} <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                         </div>
                     </div>
                 )}
                 </div>

                 <style jsx global>{`
                     .italic-safe { font-style: italic; }
                     [dir="rtl"] .italic-safe, [dir="auto"] .italic-safe { font-style: normal; }
                     .tabular-nums { font-variant-numeric: tabular-nums; }
                     .animate-spin-slow { animation: spin 8s linear infinite; }
                     @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                     .shadow-3xl { box-shadow: 0 50px 100px -20px rgba(0, 0, 0, 0.25); }
                     .no-scrollbar::-webkit-scrollbar { display: none; }
                     .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                 `}</style>
             </main>

             {/* Mobile Bottom Navigation */}
             <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#141614]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-[#1f211f] grid grid-cols-4 items-center z-50 safe-area-pb shadow-[0_-10px_30px_rgba(0,0,0,0.05)] dark:shadow-none w-full overflow-hidden">
                 <a href="/dashboard" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                     <LayoutDashboard className="w-6 h-6" />
                     <span className="text-[10px] font-bold tracking-wide truncate max-w-full">{t('dashboard')}</span>
                 </a>
                 <a href="/categories" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                     <Tags className="w-6 h-6" />
                     <span className="text-[10px] font-bold tracking-wide truncate max-w-full">{t('categories')}</span>
                 </a>
                 <a href="/voice-assistant" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                     <BrainCircuit className="w-6 h-6" />
                     <span className="text-[10px] font-bold tracking-wide truncate max-w-full">{t('aiAssistant')}</span>
                 </a>
                 <a href="/settings" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                     <SettingsIcon className="w-6 h-6" />
                     <span className="text-[10px] font-bold tracking-wide truncate max-w-full">{t('settings')}</span>
                 </a>
             </nav>
         </div>
     );
}
