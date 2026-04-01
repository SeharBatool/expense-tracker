"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "./lib/supabase";
import { Mail, Lock, ArrowRight, Loader2, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

export default function Home() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = (isSignup = false) => {
    if (!email) {
      const msg = "Email is required.";
      setError(msg);
      toast.error(msg);
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      toast.error(msg);
      return false;
    }
    if (!password) {
      const msg = "Password is required.";
      setError(msg);
      toast.error(msg);
      return false;
    }
    if (isSignup && password.length < 6) {
      const msg = "Password must be at least 6 characters.";
      setError(msg);
      toast.error(msg);
      return false;
    }
    return true;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoginLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      toast.error(error.message);
    } else {
      router.push("/dashboard");
    }
    setLoginLoading(false);
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`
      }
    });
    if (error) {
      setError(error.message);
      toast.error(error.message);
      setGoogleLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm(true)) return;
    setSignupLoading(true);
    setError(null);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) {
      setError(signUpError.message);
      toast.error(signUpError.message);
      setSignupLoading(false);
      return;
    }

    if (data.user) {
      const { error: profileError } = await supabase.from("profiles").upsert({
        id: data.user.id,
        email: data.user.email,
        trial_start: new Date().toISOString(),
        trial_end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        subscription_status: "trial"
      }, { onConflict: 'id' });

      if (profileError) {
        console.error("Profile creation error:", profileError);
        toast.error("Account created, but profile setup failed. Please sign in to retry.");
      } else {
        toast.success("Account created successfully! You can now sign in.");
      }

      setEmail("");
      setPassword("");
    }
    setSignupLoading(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    setError(null);

    if (!email) {
      setError("Please enter your email address.");
      toast.error("Email is required.");
      setResetLoading(false);
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      setError(error.message);
      toast.error(error.message);
    } else {
      toast.success("Password reset email sent! Please check your inbox.");
      setIsForgotPassword(false);
    }
    setResetLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#0c0d0c] font-sans text-zinc-900 dark:text-zinc-100 overflow-hidden">
      {/* Left Side - Hero Image */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#141614] overflow-hidden">
        {/* Image without heavy multiply blend mode */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/expense_hero.png')" }}
        />

        {/* Subtle gradient to ensure text readability at bottom, clear at top */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0d0c] via-[#141614]/40 to-transparent z-10" />

        {/* Professional text layout */}
        <div className="relative z-20 flex flex-col justify-end p-12 lg:p-24 w-full h-full">
          <div className="mb-4">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20 shadow-lg mb-6">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-white mb-4">
              Vault<span className="text-emerald-500">.</span>
            </h1>
            <p className="text-lg text-emerald-100/70 max-w-md font-normal leading-relaxed">
              Master your finances with enterprise-grade security, crystal clear insights, and modern expense tracking.
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-12 lg:p-24 bg-[#fdfdfd] dark:bg-[#0c0d0c] lg:bg-white dark:lg:bg-[#0c0d0c] relative">
        {/* Decorative background blobs for mobile/tablet */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-100/40 dark:bg-emerald-900/10 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/2 lg:hidden"></div>

        <div className="w-full max-w-md z-10">
          <div className="mb-10 text-center lg:text-left">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-emerald-600 text-white mb-6 shadow-lg shadow-emerald-600/30 lg:hidden">
              <span className="text-xl font-bold">V</span>
            </div>
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white mb-2">
              {isForgotPassword ? "Reset Password" : "Welcome back"}
            </h2>
            <p className="text-zinc-500 dark:text-zinc-400">
              {isForgotPassword ? "Enter your email to receive a reset link." : "Enter your details to access your account."}
            </p>
          </div>

          {error && (
            <div className="mb-6 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-4 rounded-xl text-sm border border-red-100 dark:border-red-800 flex items-start">
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleLogin} suppressHydrationWarning>
            <div suppressHydrationWarning>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Email address</label>
              <div className="relative" suppressHydrationWarning>
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input
                  type="email"
                  required
                  suppressHydrationWarning
                  className="w-full pl-11 pr-4 py-3 bg-zinc-50 dark:bg-[#141614] lg:bg-zinc-50/50 border border-zinc-200 dark:border-[#1f211f] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {!isForgotPassword && (
              <div suppressHydrationWarning>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Password</label>
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(true)}
                    className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative" suppressHydrationWarning>
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    suppressHydrationWarning
                    className="w-full pl-11 pr-12 py-3 bg-zinc-50 dark:bg-[#141614] lg:bg-zinc-50/50 border border-zinc-200 dark:border-[#1f211f] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col gap-3">
              {isForgotPassword ? (
                <>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    disabled={resetLoading}
                    className="group flex items-center justify-center w-full py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {resetLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        Send Reset Link
                        <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsForgotPassword(false)}
                    className="text-sm font-semibold text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 text-center py-2"
                  >
                    Back to login
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="submit"
                    disabled={loginLoading || signupLoading || googleLoading}
                    className="group flex items-center justify-center w-full py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loginLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        Sign in
                        <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleSignup}
                    disabled={loginLoading || signupLoading || googleLoading}
                    className="flex items-center justify-center w-full py-3 px-4 border border-zinc-200 dark:border-[#1f211f] text-sm font-semibold rounded-xl text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#141614] hover:bg-zinc-50 dark:hover:bg-[#1c1e1c] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-200 dark:focus:ring-emerald-900/30 transition-all disabled:opacity-70"
                  >
                    {signupLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      "Create an account"
                    )}
                  </button>

                  <div className="relative my-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-zinc-200 dark:border-[#1f211f]"></div>
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-[#fdfdfd] dark:bg-[#0c0d0c] lg:bg-white px-2 text-zinc-400">Or continue with</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loginLoading || signupLoading || googleLoading}
                    className="flex items-center justify-center w-full py-3 px-4 border border-zinc-200 dark:border-zinc-200 dark:border-[#1f211f] text-sm font-semibold rounded-xl text-zinc-700 dark:text-zinc-300 bg-white dark:bg-[#141614] hover:bg-zinc-50 dark:hover:bg-[#1c1e1c] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-200 dark:focus:ring-emerald-900/30 transition-all disabled:opacity-70 shadow-sm"
                  >
                    {googleLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-4 h-4 mr-3" />
                        Google Account
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

