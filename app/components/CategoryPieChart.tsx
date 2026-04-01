"use client";

import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    Legend
} from "recharts";
import { Tags, AlertCircle } from "lucide-react";
import { useLanguage } from "./LanguageContext";

type Props = {
    expenses: any[];
};

export default function CategoryPieChart({ expenses }: Props) {
    const { t } = useLanguage();
    // group by category and filter out zero amounts
    const dataMap = expenses.reduce((acc: any, item: any) => {
        const name = item.category || "Other";
        acc[name] = (acc[name] || 0) + Number(item.amount);
        return acc;
    }, {});

    const data = Object.entries(dataMap)
        .map(([name, value]) => ({
            name,
            value: Number(value)
        }))
        .filter(item => item.value > 0)
        .sort((a: any, b: any) => b.value - a.value);

    // Distinct Premium Palette (Emerald, Lime, Teal, Zinc, Rose, Amber) - NO BLUE/SLATE
    const COLORS = [
        "#10b981", // Emerald 500
        "#84cc16", // Lime 500
        "#14b8a6", // Teal 500
        "#f43f5e", // Rose 500
        "#f59e0b", // Amber 500
        "#3f3f46", // Zinc 600
        "#059669", // Emerald 600
        "#4d7c0f", // Lime 700
    ];

    const totalValue = data.reduce((sum, item) => sum + item.value, 0);

    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white dark:bg-[#1c1e1c] p-3 rounded-xl border border-zinc-100 dark:border-[#2a2c2a] shadow-xl">
                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-0.5">{payload[0].name}</p>
                    <p className="text-sm font-bold text-zinc-900 dark:text-white">Rs {payload[0].value.toLocaleString()}</p>
                </div>
            );
        }
        return null;
    };

    if (expenses.length === 0 || data.length === 0) {
        return (
            <div className="bg-white dark:bg-[#141614] p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none h-full flex flex-col items-center justify-center min-h-[380px]">
                <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-full mb-3">
                    <AlertCircle className="w-8 h-8 text-zinc-300 dark:text-zinc-600" />
                </div>
                <p className="text-sm font-bold text-zinc-400 dark:text-zinc-500">{t('noData')}</p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-[#141614] p-6 rounded-3xl border border-zinc-100 dark:border-[#1f211f] shadow-xl shadow-zinc-200/40 dark:shadow-none h-full flex flex-col">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl text-emerald-600 dark:text-emerald-400">
                    <Tags className="w-5 h-5" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">{t('categorySplit')}</h2>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{t('categoryOverview')}</p>
                </div>
            </div>

            <div className="flex-1 w-full" style={{ minHeight: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            cx="35%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={5}
                            animationDuration={1500}
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend
                            layout="vertical"
                            verticalAlign="middle"
                            align="right"
                            content={({ payload }: any) => (
                                <ul className="space-y-4 pr-2">
                                    {payload.map((entry: any, index: number) => {
                                        const itemData = entry.payload;
                                        const percent = totalValue > 0 ? ((itemData.value / totalValue) * 100).toFixed(0) : "0";
                                        return (
                                            <li key={`item-${index}`} className="flex items-center gap-3 group cursor-pointer transition-all hover:translate-x-1">
                                                <div
                                                    className="w-3 h-3 rounded-full shadow-sm"
                                                    style={{ backgroundColor: entry.color }}
                                                />
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-tight group-hover:text-emerald-500 transition-colors truncate max-w-[100px]">
                                                        {t(entry.value)}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
                                                        {percent}% • Rs {itemData.value.toLocaleString()}
                                                    </span>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}