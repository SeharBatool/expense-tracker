"use client";

import { useState, useRef, useEffect } from "react";
import { Mic, Radio, Loader2, Sparkles, AlertCircle, CheckCircle2, Volume2, Square, Globe } from "lucide-react";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";
import { useLanguage } from "./LanguageContext";

export default function VoiceAssistant({ userId }: { userId: string }) {
    const { t } = useLanguage();
    const [listening, setListening] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [micLanguage, setMicLanguage] = useState<"ur-PK" | "en-US">("ur-PK");
    const [text, setText] = useState("");
    const [result, setResult] = useState<any>(null);
    const recognitionRef = useRef<any>(null);
    const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const [isSpeaking, setIsSpeaking] = useState(false);

    // Refs for robust audio management
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioQueueRef = useRef<string[]>([]);
    const currentChunkIndex = useRef<number>(0);

    // Stop audio functionality
    const stopAudio = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
        }
        audioQueueRef.current = [];
        currentChunkIndex.current = 0;
        setIsSpeaking(false);
    };

    const speakText = (message: string) => {
        if (isSpeaking) {
            stopAudio();
            return;
        }

        const isUrduScript = /[\u0600-\u06FF]/.test(message);

        // Transform message ONLY for audio (replaces symbols with words)
        // This ensures math is spoken clearly while the UI box stays clean
        const cleanMessage = message
            .replace(/\+/g, isUrduScript ? " jama " : " plus ")
            .replace(/-/g, isUrduScript ? " manfi " : " minus ")
            .replace(/=/g, isUrduScript ? " barabar hai " : " equals ")
            .replace(/\*/g, isUrduScript ? " zarab " : " multiplied by ")
            .replace(/Rs\.?\s?/gi, isUrduScript ? " rupay " : " rupees ")
            .replace(/PKR\s?/gi, isUrduScript ? " rupay " : " rupees ")
            .replace(/[*_#]/g, "") // Clean markdown
            .trim();

        // Determine language code for high-quality audio
        let lang = "en";
        if (isUrduScript) {
            lang = "ur";
        } else {
            const romanKeywords = ["bhai", "acha", "theek", "hai", "hua", "huwa", "liye", "gye", "gya", "kharch", "bache", "bachy", "kitny", "shukriya"];
            const isRomanUrdu = romanKeywords.some(k => message.toLowerCase().includes(k));
            if (isRomanUrdu) lang = "hi"; // Hindi engine handles Roman Urdu phonetics beautifully
        }

        // Chunking Logic (Max 150 chars to prevent 404 errors)
        const chunks = cleanMessage.split(/[.?!۔|]/).filter(c => c.trim().length > 0);
        const safeChunks: string[] = [];
        chunks.forEach(chunk => {
            if (chunk.length > 150) {
                const parts = chunk.match(/.{1,150}(\s|$)/g) || [chunk];
                safeChunks.push(...parts.map(p => p.trim()));
            } else {
                safeChunks.push(chunk.trim());
            }
        });

        if (safeChunks.length === 0) {
            // Fallback for very short messages
            const utterance = new SpeechSynthesisUtterance(cleanMessage);
            utterance.lang = isUrduScript ? "ur-PK" : (lang === "hi" ? "hi-IN" : "en-US");
            window.speechSynthesis.speak(utterance);
            return;
        }

        audioQueueRef.current = safeChunks;
        currentChunkIndex.current = 0;
        setIsSpeaking(true);

        const playNextChunk = () => {
            if (currentChunkIndex.current >= audioQueueRef.current.length) {
                setIsSpeaking(false);
                return;
            }

            const textToSpeak = audioQueueRef.current[currentChunkIndex.current];

            // Primary Playback Engine
            const useAudioApi = () => {
                const encodedText = encodeURIComponent(textToSpeak);
                const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodedText}&tl=${lang}&client=tw-ob`;
                const audio = new Audio(ttsUrl);
                audioRef.current = audio;
                audio.onended = () => {
                    currentChunkIndex.current++;
                    playNextChunk();
                };
                audio.onerror = () => useNativeFallback();
                audio.play().catch(() => useNativeFallback());
            };

            // Fail-safe Fallback Engine
            const useNativeFallback = () => {
                const utterance = new SpeechSynthesisUtterance(textToSpeak);
                utterance.lang = isUrduScript ? "ur-PK" : (lang === "hi" ? "hi-IN" : "en-US");
                utterance.onend = () => {
                    currentChunkIndex.current++;
                    playNextChunk();
                };
                utterance.onerror = () => {
                    currentChunkIndex.current++;
                    playNextChunk();
                };
                window.speechSynthesis.speak(utterance);
            };

            useAudioApi();
        };

        playNextChunk();
    };

    // Pre-load voices for fallback
    useEffect(() => {
        if (typeof window !== "undefined" && window.speechSynthesis) {
            window.speechSynthesis.getVoices();
        }
    }, []);

    const startListening = () => {
        const SpeechRecognition =
            (window as any).webkitSpeechRecognition ||
            (window as any).SpeechRecognition;

        if (!SpeechRecognition) {
            toast.error("Speech recognition is not supported in this browser.");
            return;
        }

        setListening(true);
        setText("");
        setResult(null);

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.lang = micLanguage; // Handles the toggled language
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = setTimeout(() => {
                recognition.stop();
            }, 8000);
        };

        recognition.onresult = (event: any) => {
            let currentTranscript = "";
            for (let i = 0; i < event.results.length; i++) {
                currentTranscript += event.results[i][0].transcript;
            }
            setText(currentTranscript);

            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = setTimeout(() => {
                recognition.stop();
                if (currentTranscript.trim()) {
                    parseText(currentTranscript);
                }
            }, 4000);
        };

        recognition.onerror = (event: any) => {
            console.error("Speech error", event.error);
            setListening(false);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        };

        recognition.onend = () => {
            setListening(false);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        };

        recognition.start();
    };

    const parseText = async (input: string) => {
        if (processing) return;
        setProcessing(true);
        const processingToast = toast.loading("AI is analyzing your voice input...");

        try {
            const res = await fetch("/api/voice-parser", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: input, userId })
            });

            const data = await res.json();
            if (data.error) throw new Error(data.error);

            const parsed = JSON.parse(data.result);
            setResult(parsed);

            await saveToDatabase(input, parsed);
            toast.success("Intelligence applied!", { id: processingToast });

            // Auto-speak the response
            if (parsed.assistantMessage) {
                speakText(parsed.assistantMessage);
            }
        } catch (err: any) {
            console.error("Parse Error:", err);
            toast.error("Failed to parse intent.", { id: processingToast });
        } finally {
            setProcessing(false);
        }
    };

    const saveToDatabase = async (originalText: string, parsed: any) => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: session, error: sessError } = await supabase
            .from("voice_sessions")
            .insert({
                user_id: user.id,
                original_text: originalText,
                response_text: JSON.stringify(parsed)
            })
            .select()
            .single();

        if (sessError) return;

        const transactions: any[] = [];
        parsed.income?.forEach((i: any) => {
            transactions.push({
                session_id: session.id,
                user_id: user.id,
                type: "income",
                amount: i.amount,
                category: i.category,
                title: i.title || i.category,
                transaction_date: new Date().toISOString().split("T")[0]
            });
        });

        parsed.expenses?.forEach((e: any) => {
            transactions.push({
                session_id: session.id,
                user_id: user.id,
                type: "expense",
                amount: e.amount,
                category: e.category,
                title: e.title || e.category,
                transaction_date: new Date().toISOString().split("T")[0]
            });
        });

        if (transactions.length) {
            await supabase.from("voice_transactions").insert(transactions);
        }
    };

    return (
        <div className="max-w-2xl mx-auto p-8 rounded-[40px] bg-white dark:bg-[#141614] border border-zinc-100 dark:border-[#1f211f] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-bl-full -z-0"></div>

            <div className="relative z-10 flex flex-col items-center text-center">
                <div className="p-4 bg-emerald-500/10 rounded-3xl mb-6">
                    <Sparkles className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                </div>

                <div className="flex items-center gap-4 mb-4">
                    <button
                        onClick={() => setMicLanguage("ur-PK")}
                        className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all duration-300 flex items-center gap-2 ${micLanguage === 'ur-PK' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200'}`}
                    >
                        <Globe className="w-3.5 h-3.5" /> {t('urduScript')}
                    </button>
                    <button
                        onClick={() => setMicLanguage("en-US")}
                        className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all duration-300 flex items-center gap-2 ${micLanguage === 'en-US' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:bg-zinc-200'}`}
                    >
                        <Globe className="w-3.5 h-3.5" /> {t('englishMode')}
                    </button>
                </div>

                <h2 className="text-3xl font-bold text-zinc-900 dark:text-white mb-2">{t('speakIntent')}</h2>
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mb-10 max-w-sm">{t('voiceSubtitle')}</p>

                <div className="relative mb-12 flex flex-col items-center justify-center">
                    {listening && (
                        <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping"></div>
                    )}
                    <button
                        onClick={!listening && !processing ? startListening : undefined}
                        disabled={processing}
                        className={`w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl ${listening ? 'bg-white text-emerald-600 scale-110' : processing ? 'bg-zinc-100 dark:bg-zinc-800' : 'bg-emerald-600 text-white hover:scale-105 active:scale-95'}`}
                    >
                        {processing ? (
                            <Loader2 className="w-10 h-10 animate-spin text-emerald-500" />
                        ) : listening ? (
                            <Radio className="w-10 h-10" />
                        ) : (
                            <Mic className="w-10 h-10" />
                        )}
                    </button>
                    <p className="mt-4 text-[10px] uppercase tracking-widest font-bold text-zinc-400">
                        {t('recordingIn')} {micLanguage === 'ur-PK' ? t('urdu') : t('english')}
                    </p>
                </div>

                {text && (
                    <div className="w-full p-6 bg-zinc-50 dark:bg-[#1c1e1c] rounded-3xl border border-zinc-100 dark:border-[#2a2c2a] mb-6 animate-in fade-in slide-in-from-bottom-5">
                        <div className="flex items-center gap-3 mb-2 text-zinc-400 font-bold text-xs uppercase tracking-widest">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> {t('detectedSpeech')}
                        </div>
                        <p dir="auto" className="text-zinc-900 dark:text-zinc-100 font-semibold text-lg italic italic-font leading-relaxed">"{text}"</p>
                    </div>
                )}

                {result && (
                    <div className="w-full space-y-6 animate-in zoom-in-95">
                        {result.assistantMessage && (
                            <div className="w-full p-6 bg-emerald-50 dark:bg-[#121c15] border border-emerald-100 dark:border-emerald-900/40 rounded-3xl shadow-lg shadow-emerald-500/5">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-widest">
                                        <Sparkles className="w-4 h-4" /> Spender AI
                                    </div>
                                    <button
                                        onClick={() => speakText(result.assistantMessage)}
                                        className={`p-2.5 rounded-xl transition-all duration-300 ${isSpeaking ? 'bg-rose-500/20 text-rose-500 hover:bg-rose-500/30' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'}`}
                                        title={isSpeaking ? "Stop speaking" : "Listen to response"}
                                    >
                                        {isSpeaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                    </button>
                                </div>
                                <div dir="auto">
                                    <p className="text-zinc-800 dark:text-zinc-200 font-semibold text-[15px] leading-relaxed whitespace-pre-wrap">
                                        {result.assistantMessage}
                                    </p>
                                </div>
                            </div>
                        )}

                        {(result.income?.length > 0 || result.expenses?.length > 0) && (
                            <div className="w-full p-6 bg-zinc-50 dark:bg-[#1a1b1a] border border-zinc-200 dark:border-[#2a2c2a] rounded-3xl">
                                <h3 className="text-sm font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                    {t('intelligenceExtracted')}
                                </h3>
                                <div className="space-y-4 text-left">
                                    {result.income?.map((i: any, idx: number) => (
                                        <div key={`inc-${idx}`} className="flex justify-between items-center p-3 bg-white dark:bg-[#202220] rounded-xl border border-zinc-100 dark:border-[#2a2c2a]">
                                             <div className="flex items-center gap-3">
                                                <div className="w-2 h-10 bg-emerald-500 rounded-full" />
                                                <div>
                                                    <p className="text-xs font-bold text-emerald-600 uppercase">{t('income')}</p>
                                                    <p className="font-bold text-zinc-900 dark:text-white">{i.title || i.category}</p>
                                                </div>
                                            </div>
                                             <span className="font-bold text-emerald-600 text-lg">Rs {i.amount.toLocaleString()}</span>
                                        </div>
                                    ))}
                                    {result.expenses?.map((e: any, idx: number) => (
                                        <div key={`exp-${idx}`} className="flex justify-between items-center p-3 bg-white dark:bg-[#202220] rounded-xl border border-zinc-100 dark:border-[#2a2c2a]">
                                             <div className="flex items-center gap-3">
                                                <div className="w-2 h-10 bg-rose-500 rounded-full" />
                                                <div>
                                                    <p className="text-xs font-bold text-rose-600 uppercase">{t('expense')}</p>
                                                    <p className="font-bold text-zinc-900 dark:text-white">{e.title || e.category}</p>
                                                </div>
                                            </div>
                                             <span className="font-bold text-rose-600 text-lg">Rs {e.amount.toLocaleString()}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}