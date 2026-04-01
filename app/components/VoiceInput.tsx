"use client";

import { useState } from "react";
import { Mic, Radio, Globe } from "lucide-react";
import { useLanguage } from "./LanguageContext";

type Props = {
    onResult: (text: string, lang: string) => void;
};

export default function VoiceInput({ onResult }: Props) {
    const { t } = useLanguage();
    const [listening, setListening] = useState(false);
    const [language, setLanguage] = useState<"en-US" | "ur-PK">("ur-PK");

    const startListening = () => {
        const SpeechRecognition =
            (window as any).SpeechRecognition ||
            (window as any).webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert("Speech recognition is not supported in this browser. Please use Chrome or Safari.");
            return;
        }

        const recognition = new SpeechRecognition();

        recognition.lang = language; // Use selected language
        recognition.interimResults = false;

        recognition.onstart = () => setListening(true);
        recognition.onend = () => setListening(false);
        recognition.onerror = () => setListening(false);

        recognition.onresult = (event: any) => {
            const text = event.results[0][0].transcript;
            onResult(text, language);
        };

        try {
            recognition.start();
        } catch (e) {
            console.error("Speech recognition error:", e);
            setListening(false);
        }
    };

    return (
        <div
            className={`relative overflow-hidden rounded-3xl border shadow-xl transition-all duration-500 transform flex flex-col ${listening ? 'bg-emerald-600 text-white border-emerald-600 shadow-emerald-600/30 scale-[1.02] z-50' : 'bg-gradient-to-br from-emerald-50 to-white dark:from-[#0c0d0c] dark:to-[#141614] hover:border-emerald-200 dark:hover:border-emerald-900 border-emerald-100 dark:border-[#1f211f] shadow-emerald-100/40 dark:shadow-none'}`}
            onClick={!listening ? startListening : undefined}
        >
            {listening && (
                <div className="absolute inset-0 flex items-center justify-center opacity-20 pointer-events-none">
                    <div className="w-[150%] h-[150%] animate-[spin_10s_linear_infinite] rounded-full bg-gradient-to-r from-transparent via-white to-transparent opacity-50 blur-3xl"></div>
                </div>
            )}

            {/* Header & Toggle Top Bar */}
            <div className="px-6 pt-6 pb-2 flex justify-between items-center w-full relative z-30">
                <div className="pointer-events-none">
                    <h2 className={`text-lg font-bold tracking-tight ${listening ? 'text-white' : 'text-emerald-900 dark:text-emerald-300'}`}>
                        {listening ? t('listening') : t('voiceInput')}
                    </h2>
                </div>

                <div className={`flex bg-zinc-200/50 dark:bg-white/10 backdrop-blur-md rounded-full p-1 border border-white/20 dark:border-white/5 transition-opacity duration-300 ${listening ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                    <button
                        onClick={(e) => { e.stopPropagation(); setLanguage("en-US"); }}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all ${language === "en-US" ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-500 dark:text-zinc-400 hover:bg-white/20'}`}
                    >
                        {t('english')}
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); setLanguage("ur-PK"); }}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase transition-all ${language === "ur-PK" ? 'bg-emerald-600 text-white shadow-sm' : 'text-zinc-500 dark:text-zinc-400 hover:bg-white/20'}`}
                    >
                        {t('urdu')}
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex flex-col items-center justify-center text-center p-6 pt-2 h-full relative z-10 w-full cursor-pointer group">
                <div className="mb-6 pointer-events-none">
                    <p className={`text-xs font-bold leading-relaxed max-w-[200px] mx-auto ${listening ? 'text-emerald-100' : 'text-emerald-500 dark:text-emerald-400'}`}>
                        {listening
                            ? (language === "en-US" ? "Speak naturally: \"Spent 500 on coffee\"" : "آواز میں خرچ بتائیں: \"کھانے پر 500 روپے خرچ ہوئے\"")
                            : (language === "en-US" ? "Tap to record your expense in English" : "ٹیپ کریں اور اردو یا رومن اردو میں بولیں")}
                    </p>
                </div>

                <div className="relative">
                    {listening && (
                        <>
                            <div className="absolute inset-0 rounded-full bg-white/40 animate-ping"></div>
                            <div className="absolute inset-[-30%] rounded-full border-[3px] border-white/30 animate-pulse transition-all duration-300"></div>
                            <div className="absolute inset-[-60%] rounded-full border-[2px] border-white/20 animate-pulse transition-all duration-300" style={{ animationDelay: '0.2s' }}></div>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); startListening(); }}
                        className={`relative z-20 flex items-center justify-center w-16 h-16 rounded-full transition-all duration-300 shadow-2xl ${listening
                            ? 'bg-white text-emerald-600 border-[4px] border-emerald-500 scale-110'
                            : 'bg-emerald-600 text-white border-4 border-emerald-100 dark:border-[#1f211f] group-hover:bg-emerald-700 group-hover:scale-110 shadow-emerald-600/30 group-hover:shadow-emerald-600/50'
                            }`}
                    >
                        {listening ? <Radio className="w-6 h-6 animate-pulse" /> : <Mic className="w-6 h-6" />}
                    </button>
                </div>
            </div>
        </div>
    );
}

