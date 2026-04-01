"use client";

import { useState, useEffect } from "react";
import Swal from "sweetalert2";
import toast from "react-hot-toast";

import {
    LayoutDashboard,
    Wallet,
    ArrowUpRight,
    ArrowDownRight,
    Plus,
    LogOut,
    Receipt,
    Calendar,
    Search,
    Trash2,
    Pencil,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    Sun,
    Moon,
    DollarSign,
    TrendingUp,
    Tags,
    BrainCircuit,
    Settings,
    X,
    CheckCircle
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useRouter } from "next/navigation";
import VoiceInput from "../components/VoiceInput";
import { useTheme } from "../components/ThemeProvider";
import { useLanguage } from "../components/LanguageContext";
import MonthlyExpenseChart from "../components/MonthlyExpenseChart";
import CategoryPieChart from "../components/CategoryPieChart";
import IncomeExpenseLineChart from "../components/IncomeExpenseLineChart";
import ExportExcelButton from "../components/ExportExcelButton";
import ExportPDFButton from "../components/ExportPDFButton";
import SubscribeButton from "../components/SubscribeButton";
import { hasActiveAI } from "../lib/subscription";


export default function DashboardPage() {
    const router = useRouter();
    const { theme, toggleTheme } = useTheme();
    const { language, t } = useLanguage();
    const [expenses, setExpenses] = useState<any[]>([]);

    const handleLogout = async () => {
        await supabase.auth.signOut();
        window.location.href = "/";
    };


    const [title, setTitle] = useState("");
    const [amount, setAmount] = useState("");
    const [date, setDate] = useState("");
    const [category, setCategory] = useState("");
    const [user, setUser] = useState<any>(null);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [filterCategory, setFilterCategory] = useState("");
    const [filterDate, setFilterDate] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [formErrors, setFormErrors] = useState<{ title?: string; amount?: string; date?: string; category?: string }>({});
    const ITEMS_PER_PAGE = 10;
    const [incomes, setIncomes] = useState<any[]>([]);
    const [incomeAmount, setIncomeAmount] = useState("");
    const [incomeSource, setIncomeSource] = useState("");
    const [incomeDate, setIncomeDate] = useState("");
    const [incomeErrors, setIncomeErrors] = useState<{ source?: string; amount?: string; date?: string }>({});
    const [categories, setCategories] = useState<any[]>([]);
    const [profile, setProfile] = useState<any>(null);
    const [pendingVoiceEntries, setPendingVoiceEntries] = useState<any[]>([]);



    const handleDelete = async (id: number) => {
        await supabase
            .from("expenses")
            .delete()
            .eq("id", id);

        fetchExpenses(); // refresh
    };

    const handleEdit = (expense: any) => {
        setTitle(expense.title);
        setAmount(expense.amount);
        setDate(expense.date);
        setCategory(expense.category);

        setEditingId(expense.id);

        // Scroll to the expense form so user can see it's been populated
        setTimeout(() => {
            document.getElementById('expense-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
        toast.success("Editing mode activated. Update the form above.");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const errors: { title?: string; amount?: string; date?: string; category?: string } = {};
        if (!title.trim()) errors.title = "Title is required";
        if (!amount) errors.amount = "Amount is required";
        else if (Number(amount) <= 0) errors.amount = "Amount must be greater than 0";
        if (!date) errors.date = "Date is required";
        if (!category) errors.category = "Please select a category";

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }
        setFormErrors({});

        //insert
        // const { error } = await supabase
        //     .from("expenses")
        //     .insert([
        //         {
        //             title,
        //             amount: Number(amount),
        //             date,
        //             category,
        //             user_id: user?.id
        //         },
        //     ]);

        // if (error) {
        //     console.log(error);
        //     return;
        // }
        if (editingId) {
            // UPDATE
            await supabase
                .from("expenses")
                .update({
                    title,
                    amount: Number(amount),
                    date,
                    category
                })
                .eq("id", editingId);

            setEditingId(null);
        } else {
            // INSERT
            await supabase.from("expenses").insert([
                {
                    title,
                    amount: Number(amount),
                    date,
                    category,
                    user_id: user.id
                }
            ]);
        }

        fetchExpenses();

        setTitle("");
        setAmount("");
        setDate("");
        setCategory("");
    };

    const submitPendingEntries = async () => {
        if (!user || pendingVoiceEntries.length === 0) return;
        
        const entriesToInsert = pendingVoiceEntries.map(e => ({
            title: e.title,
            amount: Number(e.amount),
            date: e.date,
            category: e.category,
            user_id: user.id
        }));

        const { error } = await supabase.from("expenses").insert(entriesToInsert);
        
        if (error) {
            toast.error("Failed to save voice entries.");
            console.error(error);
            return;
        }

        toast.success(`Successfully added ${entriesToInsert.length} expenses!`);
        setPendingVoiceEntries([]);
        fetchExpenses();
    };

    const updatePendingEntry = (id: number, field: string, value: any) => {
        setPendingVoiceEntries(prev => prev.map(entry => entry.id === id ? { ...entry, [field]: value } : entry));
    };

    const removePendingEntry = (id: number) => {
        setPendingVoiceEntries(prev => prev.filter(entry => entry.id !== id));
    };

    //voice logic handling 

    const handleVoice = (text: string, lang: string) => {
        console.log("Voice Transcript:", text, "Language:", lang);
        const parsedArray = parseVoiceExpense(text, lang);

        if (!parsedArray) {
            setFormErrors(prev => ({
                ...prev,
                amount: "Could not find amount in speech. Please try again."
            }));
            return;
        }

        setPendingVoiceEntries(prev => [...prev, ...parsedArray]);
        setFormErrors({});
        
        // Scroll to confirmation UI
        setTimeout(() => {
            document.getElementById('pending-voice-entries')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
    };

    const parseVoiceExpense = (text: string, lang: string) => {
        console.log("Parsing voice input:", text, "Lang:", lang);
        const today = new Date().toISOString().split("T")[0];

        const normalizeText = (t: string) => {
            return t
                .replace(/ي/g, "ی") 
                .replace(/ك/g, "ک")
                .replace(/ھ/g, "ھ")
                .replace(/[\u064B-\u065F]/g, "") 
                .replace(/[،,۔.؟?]/g, ' ') 
                .toLowerCase()
                .trim();
        };

        const convertUrduDigits = (t: string) => {
            const urduDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
            return t.split('').map(char => {
                const index = urduDigits.indexOf(char);
                return index !== -1 ? index.toString() : char;
            }).join('');
        };

        const convertedText = convertUrduDigits(text);
        const normalizedText = normalizeText(convertedText);

        // Split by conjunctions or punctuation
        const delimiters = /\s+and\s+|\s+aur\s+|\s+اور\s+|,|\./g;
        const rawChunks = normalizedText.split(delimiters).map(c => c.trim()).filter(c => c.length > 0);

        // Sub-split chunks that contain multiple numbers (e.g. "coffee 50 tea 60")
        let chunks: string[] = [];
        for (const raw of rawChunks) {
             const numMatches = raw.match(/\d+([\s,]*\d*)*/g);
             if (numMatches && numMatches.length > 1) {
                 const parts = raw.split(/(\d+)/).filter(p => p.trim() !== "");
                 let cc = "";
                 for(let i = 0; i < parts.length; i++) {
                     cc += parts[i] + " ";
                     if (/\d+/.test(parts[i])) {
                         chunks.push(cc.trim());
                         cc = ""; // reset for next item
                     }
                 }
                 if (cc.trim() && chunks.length > 0) {
                     chunks[chunks.length - 1] += " " + cc.trim();
                 } else if (cc.trim()) {
                     chunks.push(cc.trim());
                 }
             } else {
                 chunks.push(raw);
             }
        }

        const keywords: Record<string, string[]> = {
            "Food": ["food", "کھانا", "کھانے", "restaurant", "lunch", "dinner", "pizza", "burger", "roti", "salan", "chai", "tea", "coffee", "dhaba", "hotel", "khana", "khany"],
            "Transport": ["transport", "travel", "سفر", "bike", "petrol", "fuel", "uber", "indrive", "careem", "bus", "پیٹرول", "پٹرول", "تیل", "فیول", "گاڑی", "rickshaw", "auto", "van", "wagon", "diesel", "oil", "pump", "پمپ", "patrol", "car"],
            "Bills": ["bill", "بل", "electricity", "بجلی", "gas", "internet", "انٹرنیٹ", "water", "پانی", "rent", "کرایہ", "گیس", "bijli", "pani", "net", "wifi", "utility"],
            "Shopping": ["shopping", "شاپنگ", "clothes", "کپڑے", "shoes", "grocery", "rashan", "راشن", "سودا", "bazar", "market", "kiryana", "karyana", "mall"],
            "Entertainment": ["entertainment", "movie", "cinema", "fun", "تفریح", "game", "سیر", "picnic", "outing", "trip"],
            "Health": ["health", "doctor", "medicine", "دوائی", "clinic", "hospital", "ہسپتال", "علاج", "dawai", "shifa", "medical"]
        };

        const translationMap: Record<string, string> = {
            "کھانا": "Food", "کھانے": "Food", "سفر": "Travel", "بل": "Bill",
            "بجلی": "Electricity", "انٹرنیٹ": "Internet", "پانی": "Water",
            "شاپنگ": "Shopping", "کپڑے": "Clothes", "راشن": "Grocery",
            "تفریح": "Entertainment", "دوائی": "Medicine", "ہسپتال": "Hospital", "کرایہ": "Rent",
            "دیا": "Gave", "دیے": "Gave", "دی": "Gave", "دیئے": "Gave",
            "خرچ": "Spent", "پیٹرول": "Petrol", "پٹرول": "Petrol",
            "پمپ": "Pump", "تیل": "Fuel", "فیول": "Fuel", "گیس": "Gas", "گاڑی": "Car",
            "petrol": "Petrol", "pump": "Pump", "food": "Food", "bill": "Bill",
            "rent": "Rent", "buying": "Bought", "bought": "Bought", "gave": "Gave",
            "khana": "Food", "pani": "Water", "bijli": "Electric", "kapde": "Clothes",
            "diy": "Gave", "diya": "Gave", "khaya": "Food", "khayee": "Food",
            "liya": "Took", "dia": "Gave", "spent": "Spent", "spend": "Spent"
        };

        const stopWords = [
            "rupees", "rupee", "روپے", "rs", "and", "for", "with", "the", "a", "an", "is", "was",
            "پر", "کا", "کی", "میں", "نے", "کو", "سے", "کے", "لیے", "ہوئے", "آج", "پے", "پہ", "گیا", "گئی", "ہوا",
            "pe", "par", "ko", "se", "ka", "ki", "ke", "mein", "py", "pa", "ha", "hey", "tha", "thi", "the",
            "kia", "kya", "kiya", "liye", "li", "le", "liya", "khaya", "khayi", "spent", "spend", "gave", "give", "dalwaya", "dalwayi"
        ];

        const results = [];

        for (const chunk of chunks) {
            const amountMatch = chunk.match(/\d+([\s,]\d+)*/);
            if (!amountMatch) continue;

            const amountStr = amountMatch[0].replace(/[\s,]/g, '');
            const amount = Number(amountStr);
            if (isNaN(amount) || amount === 0) continue;

            let category = "Other";
            for (const [catName, keys] of Object.entries(keywords)) {
                if (keys.some(k => chunk.includes(k))) {
                    const match = categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
                    category = match ? match.name : (categories.length > 0 ? categories[0].name : catName);
                    break;
                }
            }

            let titlePart = chunk.replace(amountMatch[0], "").trim();
            const rawWords = titlePart.split(/\s+/);
            const translatedWords = rawWords
                .map(w => translationMap[w] || w)
                .filter(w => w && !stopWords.includes(w) && !/^\d+$/.test(w));

            let finalTitle = translatedWords.join(" ").trim();

            if (lang === "en-US") {
                finalTitle = finalTitle.split(/\s+/)
                    .filter(w => !/[\u0600-\u06FF]/.test(w))
                    .join(" ")
                    .trim();
            }

            if (!finalTitle || finalTitle.length < 2) {
                finalTitle = category !== "Other" ? `${category} Expense` : "Misc Expense";
            }
            finalTitle = finalTitle.charAt(0).toUpperCase() + finalTitle.slice(1);

            results.push({
                id: Date.now() + Math.random(), // Unique ID for the temporary UI list
                title: finalTitle,
                amount,
                category,
                date: today
            });
        }

        return results.length > 0 ? results : null;
    };



    //fetch method along with filters
    const fetchExpenses = async () => {
        if (!user || !user.id) return;

        let query = supabase
            .from("expenses")
            .select("*")
            .eq("user_id", user.id);

        // category filter
        if (filterCategory) {
            query = query.eq("category", filterCategory);
        }

        // date filter
        if (filterDate) {
            query = query.eq("date", filterDate);
        }

        // title search
        if (search) {
            query = query.ilike("title", `%${search}%`);
        }

        // Apply sorting so newest are always first
        query = query.order("id", { ascending: false });

        const { data, error } = await query;

        if (!error) setExpenses(data);
    };

    // const fetchExpenses = async () => {
    //     if (!user?.id) return;

    //     const { data, error } = await supabase
    //         .from("expenses")
    //         .select("*")
    //         .eq("user_id", user.id)
    //         .order("id", { ascending: false });

    //     if (data) setExpenses(data);
    // };

    // Load data when user becomes available
    useEffect(() => {
        if (user?.id) {
            fetchExpenses();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id, search, filterCategory, filterDate]);


    // Dashboard protection check and user data load
    useEffect(() => {
        const initAuth = async () => {
            const { data: { user }, error } = await supabase.auth.getUser();

            if (error || !user) {
                router.push("/");
                return;
            }

            setUser(user);

            // Fetch profile for subscription status
            const { data: profileData } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .single();

            if (profileData) {
                setProfile(profileData);
            } else {
                // Legacy user or profile missing? Create it for testing.
                const { data: newProfile } = await supabase
                    .from("profiles")
                    .insert([{
                        id: user.id,
                        email: user.email,
                        subscription_status: "trial",
                        trial_start: new Date(),
                        trial_end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                    }])
                    .select()
                    .single();
                if (newProfile) setProfile(newProfile);
            }
        };

        initAuth();

        // --- Post-Subscription Polling ---
        // If the user just came back from Stripe success, poll for status update
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get("status") === "success") {
            const pollInterval = setInterval(async () => {
                const { data } = await supabase
                    .from("profiles")
                    .select("subscription_status")
                    .eq("id", (await supabase.auth.getUser()).data.user?.id)
                    .single();

                if (data?.subscription_status === "active") {
                    // Update state and clear interval
                    fetchProfile();
                    clearInterval(pollInterval);
                    // Remove query param without reload
                    window.history.replaceState({}, document.title, "/dashboard");
                    toast.success("Welcome to Spender Pro! Access unlocked.", { icon: "✨" });
                }
            }, 3000);

            // Cleanup after 30 seconds to avoid infinite polling if something fails
            setTimeout(() => clearInterval(pollInterval), 30000);
            return () => clearInterval(pollInterval);
        }
    }, [router]);

    const fetchProfile = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();
        if (data) setProfile(data);
    };



    const fetchIncomes = async () => {
        if (!user?.id) return;
        const { data } = await supabase
            .from("incomes")
            .select("*")
            .eq("user_id", user.id)
            .order("id", { ascending: false });
        if (data) setIncomes(data);
    };

    const fetchCategories = async () => {
        if (!user?.id) return;
        const { data } = await supabase
            .from("categories")
            .select("*")
            .eq("user_id", user.id);
        setCategories(data || []);
    };

    useEffect(() => {
        if (user?.id) {
            fetchIncomes();
            fetchCategories();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const handleAddIncome = async (e: React.FormEvent) => {
        e.preventDefault();
        const errors: { source?: string; amount?: string; date?: string } = {};
        if (!incomeSource.trim()) errors.source = "Source is required";
        if (!incomeAmount) errors.amount = "Amount is required";
        else if (Number(incomeAmount) <= 0) errors.amount = "Amount must be greater than 0";
        if (!incomeDate) errors.date = "Date is required";
        if (Object.keys(errors).length > 0) { setIncomeErrors(errors); return; }
        setIncomeErrors({});

        await supabase.from("incomes").insert([{
            user_id: user.id,
            amount: Number(incomeAmount),
            source: incomeSource,
            date: incomeDate,
        }]);
        setIncomeAmount("");
        setIncomeSource("");
        setIncomeDate("");
        fetchIncomes();
    };

    const handleDeleteIncome = async (id: number) => {
        await supabase.from("incomes").delete().eq("id", id);
        fetchIncomes();
    };

    const totalIncome = incomes.reduce((sum, i) => sum + Number(i.amount), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const balance = totalIncome - totalExpenses;

    const alertThreshold = totalIncome * 0.2;

    // Low Balance Alert Logic - Improved for "Live" detection
    useEffect(() => {
        if (!totalIncome || totalIncome <= 0) return;

        const threshold = totalIncome * 0.2;

        // We only want to toast when they CROSS the threshold or if they are below it and just added an expense
        // Using a session-based approach or a more reactive one:
        const shownToken = localStorage.getItem("budget_critical_alert");

        if (balance <= threshold && !shownToken) {
            toast.error("Budget Critical: You have used more than 80% of your total income!", {
                duration: 6000,
                icon: '⚠️',
                style: {
                    border: '1px solid #f43f5e',
                    padding: '16px',
                    color: '#fff',
                    background: '#1c1e1c',
                },
            });
            localStorage.setItem("budget_critical_alert", "true");
        }

        // Reset the alert token as soon as they add enough income to be safe again (> 25% for small buffer)
        if (balance > (totalIncome * 0.25)) {
            localStorage.removeItem("budget_critical_alert");
        }
    }, [balance, totalIncome]);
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
                    <a href="/dashboard" className="flex items-center gap-4 px-4 py-3.5 bg-white dark:bg-[#1c1e1c] text-emerald-600 dark:text-emerald-400 rounded-2xl font-semibold transition-all shadow-lg shadow-emerald-500/20 dark:shadow-emerald-400/10 border border-emerald-50 dark:border-[#2a2c2a] relative group">
                        <div className="absolute inset-y-0 left-0 w-1.5 bg-emerald-600 dark:bg-emerald-400 rounded-r-full shadow-[0_0_10px_rgba(16,185,129,0.8)]"></div>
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
                <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-10 space-y-8">

                    {/* Mobile Only Header */}
                    <header className="md:hidden flex items-center justify-between bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl p-4 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-lg mb-6">
                        <div className="flex items-center gap-2">
                            <div className="bg-emerald-600 p-2 rounded-xl">
                                <Wallet className="w-5 h-5 text-white" />
                            </div>
                            <span className="text-xl font-black tracking-tighter dark:text-white">Spender<span className="text-emerald-500">.</span></span>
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
                    <header className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                        <div className="flex-shrink-0">
                            <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 dark:text-white mb-1 tracking-tight">{t('welcomeBack')}, {profile?.full_name?.split(' ')[0] || 'User'} 👋</h1>
                            <p className="text-zinc-500 dark:text-zinc-400 font-medium">{t('quickActions')}</p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
                            <div className="relative w-full sm:w-80 group">
                                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-emerald-500 transition-colors" />
                                <input
                                    type="text"
                                    placeholder={t('search')}
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-11 pr-4 py-3 border border-zinc-200 dark:border-[#1f211f] rounded-xl bg-white dark:bg-[#141614] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 w-full shadow-sm transition-all text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 hover:border-zinc-300 dark:hover:border-zinc-700 font-medium"
                                />
                            </div>
                            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                <ExportExcelButton expenses={expenses} incomes={incomes} />
                                <ExportPDFButton expenses={expenses} incomes={incomes} />
                            </div>
                        </div>
                    </header>

                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Balance Card */}
                        <div className="bg-gradient-to-br from-emerald-950 to-zinc-950 p-6 rounded-3xl shadow-xl shadow-emerald-950/20 relative overflow-hidden group text-white border border-emerald-500/20">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-bl-[100px] -z-10 transition-transform group-hover:scale-110"></div>
                            <div className="absolute bottom-0 left-0 w-24 h-24 bg-emerald-500/10 rounded-tr-[80px] blur-2xl -z-10"></div>
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <p className="text-sm font-medium text-emerald-200 mb-1">{t('totalBalance')}</p>
                                    <h3 className="text-3xl font-bold tracking-tight">Rs {balance.toLocaleString()}</h3>
                                </div>
                                <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10">
                                    <Wallet className="w-6 h-6 text-emerald-300" />
                                </div>
                            </div>
                            <div className="flex items-center text-sm pt-2">
                                <span className="flex items-center text-emerald-400 font-medium bg-emerald-400/10 px-2 py-1 rounded-lg">
                                    <ArrowUpRight className="w-4 h-4 mr-1" />
                                    +2.4%
                                </span>
                                <span className="text-emerald-200 ml-3">{t('fromLastMonth')}</span>
                            </div>
                        </div>

                        {/* Income Card */}
                        <div className="bg-white dark:bg-[#141614] p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none relative overflow-hidden group hover:border-emerald-100 dark:hover:border-emerald-800 transition-colors">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 dark:bg-emerald-950/30 rounded-bl-full -z-10 transition-transform group-hover:scale-110"></div>
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-1">{t('totalIncome')}</p>
                                    <h3 className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">Rs {totalIncome.toLocaleString()}</h3>
                                </div>
                                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-2xl ring-1 ring-emerald-100 dark:ring-emerald-800 shadow-inner group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/70 transition-colors">
                                    <ArrowDownRight className="w-6 h-6" />
                                </div>
                            </div>
                            <div className="w-full bg-zinc-50 dark:bg-zinc-800/50 rounded-full h-2 mt-6 overflow-hidden">
                                <div className="bg-gradient-to-r from-emerald-400 to-emerald-500 h-2 rounded-full w-full" ></div>
                            </div>
                        </div>

                        {/* Expenses Card */}
                        <div className="bg-white dark:bg-[#141614] p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none relative overflow-hidden group hover:border-rose-100 dark:hover:border-rose-800 transition-colors">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50 dark:bg-rose-950/30 rounded-bl-full -z-10 transition-transform group-hover:scale-110"></div>
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-1">{t('totalExpense')}</p>
                                    <h3 className="text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">Rs {totalExpenses.toLocaleString()}</h3>
                                </div>
                                <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-2xl ring-1 ring-rose-100 dark:ring-rose-800 shadow-inner group-hover:bg-rose-100 dark:group-hover:bg-rose-950/70 transition-colors">
                                    <ArrowUpRight className="w-6 h-6" />
                                </div>
                            </div>
                            <div className="w-full bg-zinc-50 dark:bg-zinc-800/50 rounded-full h-2 mt-6 overflow-hidden">
                                <div className="bg-gradient-to-r from-rose-400 to-rose-500 h-2 rounded-full" style={{ width: `${totalIncome > 0 ? Math.min((totalExpenses / totalIncome) * 100, 100) : 0}%` }} ></div>
                            </div>
                        </div>
                    </div>

                    {/* Low Balance Premium Banner - Repositioned for visibility */}
                    {/* 
                    {balance <= (totalIncome * 0.2) && totalIncome > 0 && (
                        <div className="relative overflow-hidden p-6 rounded-3xl bg-rose-500/10 border border-rose-500/20 backdrop-blur-md shadow-2xl shadow-rose-500/10 transition-all animate-in fade-in zoom-in-95 duration-500">
                            <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/5 rounded-bl-[120px] -z-10 blur-xl"></div>
                            <div className="flex flex-col md:flex-row items-center gap-5">
                                <div className="p-4 bg-rose-500/20 rounded-2xl text-rose-500 shadow-inner">
                                    <AlertCircle className="w-8 h-8 animate-bounce" />
                                </div>
                                <div className="text-center md:text-left flex-1">
                                    <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                                        <span className="px-2 py-0.5 bg-rose-500 text-[10px] font-black text-white rounded-full uppercase tracking-tighter">Emergency</span>
                                        <h4 className="text-sm font-black text-rose-500 uppercase tracking-widest">Budget Vulnerability Detected</h4>
                                    </div>
                                    <p className="text-[13px] font-bold text-zinc-600 dark:text-rose-100/70 leading-relaxed">
                                        Your current balance <span className="text-rose-500 font-extrabold">(Rs {balance.toLocaleString()})</span> is below the <span className="text-rose-500 font-extrabold">20% safety threshold</span> of your total income. Please prioritize essential spending.
                                    </p>
                                </div>
                                <div className="flex-shrink-0">
                                    <div className="px-4 py-2 bg-rose-500/20 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-black">
                                        {((balance / totalIncome) * 100).toFixed(1)}% Remaining
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    */}

                    <MonthlyExpenseChart expenses={expenses} />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <CategoryPieChart expenses={expenses} />
                        <IncomeExpenseLineChart expenses={expenses} incomes={incomes} />
                    </div>

                    {/* === TOP ROW: Add Income | Voice Input | Manual Expense === */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                        {/* Add Income Card */}
                        <div className="bg-white dark:bg-[#141614] p-4 sm:p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 rounded-bl-full -z-10"></div>
                            <div className="mb-5 flex items-center gap-3">
                                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-900/40 rounded-2xl">
                                    <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">{t('addIncome')}</h2>
                                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('logEarnings')}</p>
                                </div>
                            </div>
                            <form onSubmit={handleAddIncome} className="space-y-3">
                                <div>
                                    <input
                                        type="text"
                                        placeholder={t('sourcePlaceholder')}
                                        value={incomeSource}
                                        onChange={(e) => { setIncomeSource(e.target.value); setIncomeErrors(prev => ({ ...prev, source: undefined })); }}
                                        className={`w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 ${incomeErrors.source ? 'border-rose-400' : 'border-zinc-200 dark:border-zinc-700'}`}
                                    />
                                    {incomeErrors.source && <p className="mt-1 text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{incomeErrors.source}</p>}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-xs">Rs</span>
                                            <input
                                                type="number"
                                                placeholder="0.00"
                                                value={incomeAmount}
                                                onChange={(e) => { setIncomeAmount(e.target.value); setIncomeErrors(prev => ({ ...prev, amount: undefined })); }}
                                                className={`w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-zinc-800 border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 ${incomeErrors.amount ? 'border-rose-400' : 'border-zinc-200 dark:border-zinc-700'}`}
                                            />
                                        </div>
                                        {incomeErrors.amount && <p className="mt-1 text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{incomeErrors.amount}</p>}
                                    </div>
                                    <div>
                                        <input
                                            type="date"
                                            value={incomeDate}
                                            onChange={(e) => { setIncomeDate(e.target.value); setIncomeErrors(prev => ({ ...prev, date: undefined })); }}
                                            className={`w-full px-3 py-2.5 bg-zinc-50 dark:bg-zinc-800 border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 ${incomeErrors.date ? 'border-rose-400' : 'border-zinc-200 dark:border-zinc-700'}`}
                                        />
                                        {incomeErrors.date && <p className="mt-1 text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{incomeErrors.date}</p>}
                                    </div>
                                </div>
                                <button
                                    type="submit"
                                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/40 hover:-translate-y-0.5 active:translate-y-0"
                                >
                                    <Plus className="w-4 h-4" /> {t('addIncome')}
                                </button>
                            </form>
                        </div>

                        {/* Voice Input Card */}
                        <VoiceInput onResult={handleVoice} />

                        {/* Manual Expense Card */}
                        <div id="expense-form" className="bg-white dark:bg-[#141614] p-4 sm:p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-50 dark:bg-emerald-950/20 rounded-bl-full -z-10"></div>
                            <div className="mb-5 flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl">
                                        <Pencil className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <div>
                                        <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">{editingId ? t('updateExpense') : t('manualEntry')}</h2>
                                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{editingId ? t('modifyDetails') : t('enterManually')}</p>
                                    </div>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-3">
                                <div>
                                    <input
                                        type="text"
                                        placeholder={t('titlePlaceholder')}
                                        value={title}
                                        onChange={(e) => { setTitle(e.target.value); setFormErrors(prev => ({ ...prev, title: undefined })); }}
                                        className={`w-full px-4 py-2.5 bg-zinc-50 dark:bg-[#0c0d0c] border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 ${formErrors.title ? 'border-rose-400' : 'border-zinc-200 dark:border-[#1f211f]'}`}
                                    />
                                    {formErrors.title && <p className="mt-1 text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{formErrors.title}</p>}
                                </div>
                                <div className="relative">
                                    <select
                                        value={category}
                                        onChange={(e) => { setCategory(e.target.value); setFormErrors(prev => ({ ...prev, category: undefined })); }}
                                        className={`w-full px-4 py-2.5 bg-zinc-50 dark:bg-[#0c0d0c] border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 appearance-none cursor-pointer ${formErrors.category ? 'border-rose-400' : 'border-zinc-200 dark:border-[#1f211f]'}`}
                                    >
                                        <option value="" disabled>{t('selectCategory')}</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.name}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-zinc-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                    </div>
                                </div>
                                {formErrors.category && <p className="text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{formErrors.category}</p>}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 font-bold text-xs">Rs</span>
                                            <input
                                                type="number"
                                                value={amount}
                                                onChange={(e) => { setAmount(e.target.value); setFormErrors(prev => ({ ...prev, amount: undefined })); }}
                                                placeholder="0.00"
                                                className={`w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-[#0c0d0c] border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 ${formErrors.amount ? 'border-rose-400' : 'border-zinc-200 dark:border-[#1f211f]'}`}
                                            />
                                        </div>
                                        {formErrors.amount && <p className="mt-1 text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{formErrors.amount}</p>}
                                    </div>
                                    <div>
                                        <input
                                            type="date"
                                            value={date}
                                            onChange={(e) => { setDate(e.target.value); setFormErrors(prev => ({ ...prev, date: undefined })); }}
                                            className={`w-full px-3 py-2.5 bg-zinc-50 dark:bg-[#0c0d0c] border rounded-xl text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 ${formErrors.date ? 'border-rose-400' : 'border-zinc-200 dark:border-[#1f211f]'}`}
                                        />
                                        {formErrors.date && <p className="mt-1 text-xs font-bold text-rose-500 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{formErrors.date}</p>}
                                    </div>
                                </div>
                                <button
                                    type="submit"
                                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/40 hover:-translate-y-0.5 active:translate-y-0"
                                >
                                    {editingId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                    {editingId ? t('updateExpense') : t('addExpense')}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Pending Voice Entries Confirmation UI */}
                    {pendingVoiceEntries.length > 0 && (
                        <div id="pending-voice-entries" className="bg-white dark:bg-[#141614] rounded-3xl border border-emerald-500/30 shadow-2xl shadow-emerald-500/10 p-6 overflow-hidden relative">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-bl-full -z-10 blur-xl"></div>
                            
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="p-2.5 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl">
                                        <BrainCircuit className="w-6 h-6 animate-pulse" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight">Review Voice Entries</h2>
                                        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Please review your parsed expenses before saving.</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setPendingVoiceEntries([])}
                                    className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-3 mb-6">
                                {pendingVoiceEntries.map((entry, idx) => (
                                    <div key={entry.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-zinc-50 dark:bg-[#0c0d0c] p-3 rounded-2xl border border-zinc-200 dark:border-[#1f211f]">
                                        <div className="md:col-span-1 flex justify-center text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 py-2 rounded-lg">
                                            #{idx + 1}
                                        </div>
                                        <div className="md:col-span-4 flex flex-col gap-1">
                                            <input 
                                                value={entry.title} 
                                                onChange={e => updatePendingEntry(entry.id, 'title', e.target.value)}
                                                className="w-full bg-transparent text-sm font-bold focus:outline-none border-b border-dashed border-zinc-300 dark:border-zinc-700 py-1 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
                                                placeholder="Title"
                                            />
                                        </div>
                                        <div className="md:col-span-3">
                                            <select 
                                                value={entry.category} 
                                                onChange={e => updatePendingEntry(entry.id, 'category', e.target.value)}
                                                className="w-full bg-white dark:bg-[#141614] border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs font-bold py-2 px-2 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer text-zinc-900 dark:text-zinc-100"
                                            >
                                                {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                                                {!categories.some(c => c.name === entry.category) && <option value={entry.category}>{entry.category}</option>}
                                            </select>
                                        </div>
                                        <div className="md:col-span-3 flex items-center">
                                            <span className="text-zinc-400 text-xs font-bold mr-1">Rs</span>
                                            <input 
                                                type="number"
                                                value={entry.amount} 
                                                onChange={e => updatePendingEntry(entry.id, 'amount', e.target.value)}
                                                className="w-full bg-transparent text-sm font-bold focus:outline-none border-b border-dashed border-zinc-300 dark:border-zinc-700 py-1 text-zinc-900 dark:text-zinc-100"
                                            />
                                        </div>
                                        <div className="md:col-span-1 flex justify-end">
                                            <button 
                                                onClick={() => removePendingEntry(entry.id)}
                                                className="p-1.5 text-zinc-400 hover:text-rose-500 bg-white dark:bg-[#141614] rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-sm transition-all"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <button
                                onClick={submitPendingEntries}
                                className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-black text-sm rounded-xl shadow-xl shadow-emerald-500/20 hover:shadow-emerald-500/40 transition-all hover:-translate-y-0.5"
                            >
                                <CheckCircle className="w-5 h-5" />
                                Confirm & Save {pendingVoiceEntries.length} Entries
                            </button>
                        </div>
                    )}

                    {/* === BOTTOM ROW: Income List (narrow) | Expense List (wide) === */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                        {/* Income List — Narrower */}
                        <div className="lg:col-span-4 space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">{t('incomeHistory')}</h2>
                                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1.5 rounded-lg">{incomes.length} {t('entries')}</span>
                            </div>
                            <div className="bg-white dark:bg-[#141614] rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none overflow-hidden">
                                <div className="divide-y divide-zinc-100 dark:divide-[#1f211f]">
                                    {incomes.length === 0 && (
                                        <div className="px-5 py-10 text-center text-zinc-500 dark:text-zinc-400 font-medium">
                                            <div className="flex flex-col items-center gap-2">
                                                <div className="w-12 h-12 bg-zinc-50 dark:bg-[#1c1e1c] rounded-full flex items-center justify-center">
                                                    <TrendingUp className="w-6 h-6 text-zinc-300 dark:text-zinc-700" />
                                                </div>
                                                <p className="text-sm">{t('noIncomes')}</p>
                                            </div>
                                        </div>
                                    )}
                                    {incomes.map((inc) => (
                                        <div key={inc.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-zinc-50/80 dark:hover:bg-[#1c1e1c] transition-all group">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 shrink-0">
                                                    <DollarSign className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">{inc.source}</p>
                                                    <p className="text-xs text-zinc-400 dark:text-zinc-500">{new Date(inc.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="font-black text-sm text-emerald-600 dark:text-emerald-400">+Rs {Number(inc.amount).toLocaleString()}</span>
                                                <button
                                                    onClick={() => handleDeleteIncome(inc.id)}
                                                    className="p-1.5 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-all"
                                                    title={t('delete')}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Expense List — Wider */}
                        <div className="lg:col-span-8 space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">{t('expenseTransactions')}</h2>
                                <span className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 px-3 py-1.5 rounded-lg">{expenses.length} {t('totalCount')}</span>
                            </div>

                            {/* Filters */}
                            <div className="bg-white dark:bg-[#141614] p-4 rounded-2xl border border-zinc-100 dark:border-[#1f211f] shadow-md dark:shadow-none flex flex-col sm:flex-row gap-3">
                                <div className="relative flex w-full group">
                                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                                    <input
                                        placeholder={t('searchExpenses')}
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-[#0c0d0c] border border-zinc-200 dark:border-[#1f211f] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500"
                                    />
                                </div>
                                <div className="relative sm:w-36">
                                    <select
                                        value={filterCategory}
                                        onChange={(e) => setFilterCategory(e.target.value)}
                                        className="w-full px-3 py-2.5 bg-zinc-50 dark:bg-[#0c0d0c] border border-zinc-200 dark:border-[#1f211f] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100 appearance-none cursor-pointer"
                                    >
                                        <option value="">{t('allCategories')}</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.name}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-zinc-400">
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                    </div>
                                </div>
                                <input
                                    type="date"
                                    value={filterDate}
                                    onChange={(e) => setFilterDate(e.target.value)}
                                    className="w-full sm:w-36 px-3 py-2.5 bg-zinc-50 dark:bg-[#0c0d0c] border border-zinc-200 dark:border-[#1f211f] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium text-zinc-900 dark:text-zinc-100"
                                />
                                {(search || filterCategory || filterDate) && (
                                    <button
                                        onClick={() => { setSearch(""); setFilterCategory(""); setFilterDate(""); }}
                                        className="px-4 py-2.5 text-xs font-bold text-white bg-zinc-900 dark:bg-emerald-600 hover:bg-black dark:hover:bg-emerald-500 rounded-xl transition-all"
                                    >
                                        {t('clear')}
                                    </button>
                                )}
                            </div>

                            {/* Table */}
                            <div className="bg-white dark:bg-[#141614] rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse block md:table">
                                        <thead className="hidden md:table-header-group">
                                            <tr className="bg-zinc-50 dark:bg-[#1c1e1c] border-b border-zinc-100 dark:border-[#1f211f] text-zinc-500 dark:text-zinc-400 text-xs uppercase tracking-wider block md:table-row">
                                                <th className="px-5 py-4 font-bold block md:table-cell">{t('title')}</th>
                                                <th className="px-5 py-4 font-bold block md:table-cell">{t('category')}</th>
                                                <th className="px-5 py-4 font-bold hidden md:table-cell">{t('date')}</th>
                                                <th className="px-5 py-4 font-bold text-right block md:table-cell">{t('amount')}</th>
                                                <th className="px-5 py-4 font-bold text-right block md:table-cell">{t('actions')}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="block md:table-row-group divide-y divide-zinc-100/80 dark:divide-[#1f211f]">
                                            {expenses.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map((expense) => (
                                                <tr key={expense.id} className="hover:bg-zinc-50/80 dark:hover:bg-[#1c1e1c] transition-all group block md:table-row p-4 md:p-0">
                                                    <td className="px-2 md:px-5 py-2 md:py-3.5 block md:table-cell border-b border-dashed border-zinc-100 dark:border-zinc-800 md:border-none flex justify-between items-center">
                                                        <span className="md:hidden text-xs font-bold text-zinc-500 uppercase">{t('title')}</span>
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
                                                                <Receipt className="w-4 h-4" />
                                                            </div>
                                                            <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{expense.title}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-2 md:px-5 py-2 md:py-3.5 block md:table-cell border-b border-dashed border-zinc-100 dark:border-zinc-800 md:border-none flex justify-between items-center">
                                                        <span className="md:hidden text-xs font-bold text-zinc-500 uppercase">{t('category')}</span>
                                                        <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-500/20">{expense.category}</span>
                                                    </td>
                                                    <td className="px-2 md:px-5 py-2 md:py-3.5 hidden md:table-cell">
                                                        <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                                                            <Calendar className="w-3.5 h-3.5" />
                                                            <span className="text-xs font-bold">{new Date(expense.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-2 md:px-5 py-2 md:py-3.5 block md:table-cell border-b border-dashed border-zinc-100 dark:border-zinc-800 md:border-none flex justify-between items-center md:text-right">
                                                        <span className="md:hidden text-xs font-bold text-zinc-500 uppercase text-right">{t('amount')} & {t('date')}</span>
                                                        <div className="flex flex-col items-end">
                                                            <span className="font-black text-sm text-rose-600 dark:text-rose-400">-Rs {Number(expense.amount).toLocaleString()}</span>
                                                            <span className="text-[10px] text-zinc-400 md:hidden">{new Date(expense.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-2 md:px-5 py-3 md:py-3.5 text-right block md:table-cell flex justify-end">
                                                        <div className="flex justify-end gap-1 transition-opacity">
                                                            <button
                                                                onClick={() => handleEdit(expense)}
                                                                className="p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-xl transition-all"
                                                                title={t('edit')}
                                                            >
                                                                <Pencil className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(expense.id)}
                                                                className="p-2 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"
                                                                title={t('delete')}
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {expenses.length === 0 && (
                                                <tr>
                                                    <td colSpan={5} className="px-5 py-10 text-center text-zinc-500 dark:text-zinc-400 font-medium">
                                                        <div className="flex flex-col items-center justify-center gap-2">
                                                            <div className="w-12 h-12 bg-zinc-50 dark:bg-zinc-800 rounded-full flex items-center justify-center">
                                                                <Receipt className="w-6 h-6 text-zinc-300 dark:text-zinc-600" />
                                                            </div>
                                                            <p className="text-sm">{t('noTransactions')}</p>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                {/* Pagination */}
                                {expenses.length > ITEMS_PER_PAGE && (
                                    <div className="flex items-center justify-between px-5 py-3 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/30">
                                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                            {((currentPage - 1) * ITEMS_PER_PAGE) + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, expenses.length)} {t('totalOf')} {expenses.length}
                                        </p>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                                disabled={currentPage === 1}
                                                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-zinc-200 dark:border-zinc-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                                            >
                                                <ChevronLeft className="w-3.5 h-3.5" /> {t('prev')}
                                            </button>
                                            {Array.from({ length: Math.ceil(expenses.length / ITEMS_PER_PAGE) }, (_, i) => (
                                                <button
                                                    key={i + 1}
                                                    onClick={() => setCurrentPage(i + 1)}
                                                    className={`w-8 h-8 text-xs font-bold rounded-lg transition-all ${currentPage === i + 1
                                                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                                                        : 'border border-zinc-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                                                        }`}
                                                >
                                                    {i + 1}
                                                </button>
                                            ))}
                                            <button
                                                onClick={() => setCurrentPage(p => Math.min(Math.ceil(expenses.length / ITEMS_PER_PAGE), p + 1))}
                                                disabled={currentPage === Math.ceil(expenses.length / ITEMS_PER_PAGE)}
                                                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-zinc-200 dark:border-zinc-700 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300"
                                            >
                                                {t('next')} <ChevronRight className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#141614]/95 backdrop-blur-xl border-t border-zinc-200 dark:border-[#1f211f] flex justify-around items-center px-2 py-3 z-50 safe-area-pb shadow-[0_-10px_30px_rgba(0,0,0,0.05)] dark:shadow-none">
                <a href="/dashboard" className="flex flex-col items-center gap-1.5 p-2 text-emerald-600 dark:text-emerald-400">
                    <LayoutDashboard className="w-6 h-6" />
                    <span className="text-[10px] font-bold tracking-wide">{t('dashboard')}</span>
                </a>
                <a href="/categories" className="flex flex-col items-center gap-1.5 p-2 text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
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

