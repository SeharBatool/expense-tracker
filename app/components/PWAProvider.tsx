"use client";

import { useEffect, useState } from "react";

export default function PWAProvider({ children }: { children: React.ReactNode }) {
    const [isStandalone, setIsStandalone] = useState(false);
    const [showSplash, setShowSplash] = useState(true);

    useEffect(() => {
        // Check if app is running in standalone mode (PWA installed)
        const isPWA = window.matchMedia('(display-mode: standalone)').matches ||
            (window.navigator as any).standalone === true;

        setIsStandalone(isPWA);

        if (isPWA) {
            // Hide splash screen after 2.5s for a nice smooth entry into the app
            const timer = setTimeout(() => setShowSplash(false), 2500);
            return () => clearTimeout(timer);
        } else {
            setShowSplash(false);
        }
    }, []);

    useEffect(() => {
        // Safely register Service Worker
        if ("serviceWorker" in navigator) {
            window.addEventListener("load", () => {
                navigator.serviceWorker
                    .register("/sw.js")
                    .then((registration) => {
                        console.log("SW registered: ", registration);
                    })
                    .catch((registrationError) => {
                        console.log("SW registration failed: ", registrationError);
                    });
            });
        }
    }, []);

    return (
        <>
            {showSplash && isStandalone && (
                <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white dark:bg-[#0c0d0c] transition-opacity duration-1000 ease-in-out" style={{ opacity: showSplash ? 1 : 0 }}>
                    <div className="w-24 h-24 bg-emerald-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-emerald-600/40 mb-8 animate-pulse">
                        <span className="text-4xl font-extrabold text-white">V</span>
                    </div>
                    <h2 className="text-3xl font-black tracking-tight text-zinc-900 dark:text-white">Vault</h2>
                    <p className="mt-4 text-zinc-500 font-medium tracking-widest text-sm uppercase">Securing Your Finances...</p>
                </div>
            )}
            {children}
        </>
    );
}
