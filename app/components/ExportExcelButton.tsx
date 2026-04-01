"use client";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { FileDown } from "lucide-react";
import { useLanguage } from "./LanguageContext";

type Props = {
    expenses: any[];
    incomes: any[];
};

export default function ExportExcelButton({ expenses, incomes }: Props) {
    const { t } = useLanguage();
    const exportExcel = () => {
        const wb = XLSX.utils.book_new();

        // -------- Total Summary Sheet --------
        const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
        const totalIncomes = incomes.reduce((sum, i) => sum + Number(i.amount), 0);
        const netWorth = totalIncomes - totalExpenses;

        const summaryData = [
            { "Metric": "Total Income", "Value": `Rs ${totalIncomes.toLocaleString()}` },
            { "Metric": "Total Expenses", "Value": `Rs ${totalExpenses.toLocaleString()}` },
            { "Metric": "Net Savings", "Value": `Rs ${netWorth.toLocaleString()}` },
            { "Metric": "Report Date", "Value": new Date().toLocaleDateString() }
        ];

        const summarySheet = XLSX.utils.json_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, summarySheet, "Financial Summary");

        // -------- Expenses sheet --------
        const expenseData = expenses.map((e) => ({
            Title: e.title,
            Amount: Number(e.amount),
            Category: e.category,
            Date: new Date(e.date).toLocaleDateString(),
            "Added On": new Date(e.created_at).toLocaleString()
        }));

        const expenseSheet = XLSX.utils.json_to_sheet(expenseData);
        XLSX.utils.book_append_sheet(wb, expenseSheet, "Detailed Expenses");

        // -------- Income sheet --------
        const incomeData = incomes.map((i) => ({
            Source: i.source,
            Amount: Number(i.amount),
            Date: new Date(i.date).toLocaleDateString(),
            "Added On": new Date(i.created_at).toLocaleString()
        }));

        const incomeSheet = XLSX.utils.json_to_sheet(incomeData);
        XLSX.utils.book_append_sheet(wb, incomeSheet, "Detailed Income");

        // download
        const excelBuffer = XLSX.write(wb, {
            bookType: "xlsx",
            type: "array",
        });

        const blob = new Blob([excelBuffer], {
            type: "application/octet-stream",
        });

        const fileName = `Financial_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
        saveAs(blob, fileName);
    };

    return (
        <button
            onClick={exportExcel}
            className="group w-full sm:w-auto flex items-center justify-center gap-2 px-3 sm:px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 active:scale-95 transition-all outline-none"
        >
            <FileDown className="w-4 h-4 flex-shrink-0" />
            <span className="hidden sm:inline whitespace-nowrap">{t('generateReport')}</span>
            <span className="inline sm:hidden">{t('generateReport')}</span>
        </button>
    );
}