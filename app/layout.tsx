import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ThemeProvider from "./components/ThemeProvider";
import { Toaster } from "react-hot-toast";

import PWAProvider from "./components/PWAProvider";
import LanguageProvider from "./components/LanguageContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const viewport = {
  themeColor: "#10b981",
};

export const metadata: Metadata = {
  title: "Vault Expense Tracker",
  description: "Master your finances with enterprise-grade security and modern expense tracking.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Vault",
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} antialiased font-sans`}
        suppressHydrationWarning
      >
        <PWAProvider>
          <LanguageProvider>
            <ThemeProvider>
              {children}
              <Toaster
              position="top-right"
              reverseOrder={false}
              toastOptions={{
                style: {
                  background: '#141614',
                  color: '#fff',
                  border: '1px solid #1f211f',
                  borderRadius: '16px',
                  fontSize: '14px',
                  fontWeight: '600',
                },
              }}
            />
          </ThemeProvider>
          </LanguageProvider>
        </PWAProvider>
      </body>
    </html>
  );
}
