"use client";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
    Cell,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { useLanguage } from "./LanguageContext";

type Props = {
    expenses: any[];
};

export default function MonthlyExpenseChart({ expenses }: Props) {
    const { t } = useLanguage();
    // group expenses by month and sort them
    const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const monthlyDataMap = expenses.reduce((acc: any, item: any) => {
        const date = new Date(item.date);
        const month = date.toLocaleString("default", { month: "short" });
        acc[month] = (acc[month] || 0) + Number(item.amount);
        return acc;
    }, {});

    const monthlyData = monthOrder
        .filter(m => monthlyDataMap[m] !== undefined)
        .map(m => ({
            month: m,
            amount: monthlyDataMap[m]
        }));

    // If no data, show some dummy zero bars for structure if needed, or just slice
    const data = monthlyData.length > 0 ? monthlyData : [{ month: "No Data", amount: 0 }];

    // Calculate simple insights for the user
    const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const avgMonthly = data.length > 0 ? totalSpent / data.length : 0;
    const currentMonthData = data[data.length - 1];
    const isAboveAvg = currentMonthData && currentMonthData.amount > avgMonthly;

    const formatter = (value: number) => {
        if (value >= 1000000) return `Rs ${(value / 1000000).toFixed(1)}M`;
        if (value >= 1000) return `Rs ${(value / 1000).toFixed(1)}k`;
        return `Rs ${value}`;
    };

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white dark:bg-[#1c1e1c] p-4 rounded-2xl border border-zinc-100 dark:border-[#2a2c2a] shadow-2xl backdrop-blur-md">
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.2em] mb-1">{label}</p>
                    <p className="text-xl font-bold text-zinc-900 dark:text-white">Rs {payload[0].value.toLocaleString()}</p>
                    <div className="mt-2 text-[10px] font-bold text-zinc-400">
                        {payload[0].value > avgMonthly ? `🚀 ${t('higherThanAvg')}` : `✅ ${t('belowAvg')}`}
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="bg-white dark:bg-[#141614] p-4 sm:p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none h-full flex flex-col">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl text-emerald-600 dark:text-emerald-400">
                    <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">{t('monthlySpending')}</h2>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('expenseHistory')}</p>
                </div>
            </div>

            <div style={{ width: "100%", height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                        <defs>
                            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
                                <stop offset="100%" stopColor="#059669" stopOpacity={0.8} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" className="dark:stroke-zinc-800" opacity={0.4} />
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
                        <Tooltip
                            cursor={{ fill: 'rgba(16, 185, 129, 0.05)', radius: 8 }}
                            content={({ active, payload, label }: any) => {
                                if (active && payload && payload.length) {
                                    return (
                                        <div className="bg-white dark:bg-[#1c1e1c] p-3 rounded-xl border border-zinc-100 dark:border-[#2a2c2a] shadow-xl">
                                            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-0.5">{label}</p>
                                            <p className="text-sm font-bold text-zinc-900 dark:text-white">Rs {payload[0].value.toLocaleString()}</p>
                                        </div>
                                    );
                                }
                                return null;
                            }}
                        />
                        <Bar
                            dataKey="amount"
                            radius={[6, 6, 6, 6]}
                            barSize={30}
                            fill="url(#barGradient)"
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}