"use client";

import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    Legend,
    CartesianGrid,
} from "recharts";
import { TrendingUp, AlertCircle } from "lucide-react"; // Keep TrendingUp, add AlertCircle
import { useLanguage } from "./LanguageContext";

type Props = {
    expenses: any[];
    incomes: any[];
};

export default function IncomeExpenseLineChart({
    expenses,
    incomes,
}: Props) {
    const { t } = useLanguage();
    const map: any = {};

    // Group by month for a cleaner trend
    const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Group expenses
    expenses.forEach((e) => {
        const date = new Date(e.date);
        const month = date.toLocaleString("default", { month: "short" });
        if (!map[month]) map[month] = { month, expense: 0, income: 0 };
        map[month].expense += Number(e.amount);
    });

    // Group incomes
    incomes.forEach((i) => {
        const date = new Date(i.date);
        const month = date.toLocaleString("default", { month: "short" });
        if (!map[month]) map[month] = { month, expense: 0, income: 0 };
        map[month].income += Number(i.amount);
    });

    const data = monthOrder
        .filter(m => map[m])
        .map(m => map[m]);

    const finalData = data.length > 0 ? data : [{ month: "No Data", expense: 0, income: 0 }];

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white dark:bg-[#1c1e1c] p-4 rounded-2xl border border-zinc-100 dark:border-[#2a2c2a] shadow-xl">
                    <p className="text-[10px] font-medium text-zinc-400 uppercase tracking-widest mb-2">{label}</p>
                    <div className="space-y-1">
                        <div className="flex items-center justify-between gap-6">
                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{t('income')}</span>
                            <span className="text-sm font-semibold text-zinc-900 dark:text-white">Rs {payload[0].value.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                            <span className="text-xs font-medium text-rose-600 dark:text-rose-400">{t('expense')}</span>
                            <span className="text-sm font-semibold text-zinc-900 dark:text-white">Rs {payload[1].value.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="bg-white dark:bg-[#141614] p-4 sm:p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none h-full">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl text-zinc-600 dark:text-zinc-400">
                    <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-white tracking-tight">{t('financialBalance')}</h2>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('incomeVsExpense')}</p>
                </div>
            </div>

            <div style={{ width: "100%", height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={finalData} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" className="dark:stroke-zinc-800/50" opacity={0.4} />
                        <XAxis
                            dataKey="month"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'currentColor', fontSize: 11, fontWeight: 700 }}
                            className="text-zinc-400 dark:text-zinc-600"
                            dy={10}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            width={70}
                            tick={{ fill: 'currentColor', fontSize: 11, fontWeight: 700 }}
                            className="text-zinc-400 dark:text-zinc-500"
                            tickFormatter={(v) => `Rs ${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend verticalAlign="top" height={36} />

                        <Line
                            type="monotone"
                            dataKey="income"
                            stroke="#10b981"
                            strokeWidth={3}
                            dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                        />
                        <Line
                            type="monotone"
                            dataKey="expense"
                            stroke="#f43f5e"
                            strokeWidth={3}
                            dot={{ r: 4, fill: '#f43f5e', strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 6, fill: '#f43f5e', stroke: '#fff', strokeWidth: 2 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}