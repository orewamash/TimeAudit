"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signup, signInWithGoogle } from "@/lib/auth/actions";
import { toast } from "sonner";
import { Eye, EyeOff, ArrowRight, Sparkles } from "lucide-react";
import { motion } from "motion/react";

export default function SignupPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(formData: FormData) {
    setIsLoading(true);
    try {
      const result = await signup(formData);
      if (result?.error) toast.error(result.error);
    } catch (error: any) {
      if (
        (error instanceof Error && error.message?.includes("NEXT_REDIRECT")) ||
        (error?.digest?.includes("NEXT_REDIRECT")) ||
        (typeof error === "string" && error === "NEXT_REDIRECT")
      ) {
        throw error;
      }
      toast.error("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setIsGoogleLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result?.error) {
        if (result.error.includes("provider is not enabled")) {
          toast.error("Google Auth is not enabled. Please use Email/Password.", { duration: 5000 });
        } else {
          toast.error(result.error);
        }
      } else if (result?.url) {
        window.location.href = result.url;
      }
    } catch (error: any) {
      if (
        (error instanceof Error && error.message?.includes("NEXT_REDIRECT")) ||
        (error?.digest?.includes("NEXT_REDIRECT")) ||
        (typeof error === "string" && error === "NEXT_REDIRECT")
      ) {
        throw error;
      }
      toast.error("Failed to sign in with Google");
    } finally {
      setIsGoogleLoading(false);
    }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      className="space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6EE7B7]/10 text-[#6EE7B7] text-xs font-medium mb-4">
          <Sparkles className="w-3 h-3" /> Start for free
        </div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">Create your account</h1>
        <p className="text-[var(--muted-foreground)] mt-1 text-sm">Start tracking your time with AI</p>
      </div>

      <form action={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="text-sm font-medium text-[var(--foreground)]">Full name</label>
          <input id="fullName" name="fullName" type="text" placeholder="John Doe"
            className="w-full h-11 px-4 rounded-xl bg-[var(--surface-0)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:border-[var(--primary)]/50 transition-all text-sm" />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium text-[var(--foreground)]">Email</label>
          <input id="email" name="email" type="email" placeholder="you@example.com" required
            className="w-full h-11 px-4 rounded-xl bg-[var(--surface-0)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:border-[var(--primary)]/50 transition-all text-sm" />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium text-[var(--foreground)]">Password</label>
          <div className="relative">
            <input id="password" name="password" type={showPassword ? "text" : "password"} placeholder="••••••••" required minLength={6}
              className="w-full h-11 px-4 pr-11 rounded-xl bg-[var(--surface-0)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:border-[var(--primary)]/50 transition-all text-sm" />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors p-1">
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Must be at least 6 characters</p>
        </div>

        <Button type="submit" disabled={isLoading}
          className="w-full h-11 bg-[var(--primary)] text-[var(--primary-foreground)] font-medium rounded-xl hover:opacity-90 transition-all disabled:opacity-50 press-effect group">
          {isLoading ? (
            <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-[var(--primary-foreground)]/30 border-t-[var(--primary-foreground)] rounded-full animate-spin" /> Creating account...</span>
          ) : (
            <span className="flex items-center gap-2">Create account <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></span>
          )}
        </Button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-[var(--border)]" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-[var(--surface-1)] px-3 text-[var(--muted-foreground)]">Or continue with</span>
        </div>
      </div>

      <Button type="button" variant="outline" disabled={isGoogleLoading} onClick={handleGoogleSignIn}
        className="w-full h-11 border-[var(--border)] rounded-xl hover:bg-[var(--surface-0)] transition-all press-effect">
        {isGoogleLoading ? "Connecting..." : (
          <>
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continue with Google
          </>
        )}
      </Button>

      <div className="text-center text-sm">
        <p className="text-[var(--muted-foreground)]">
          Already have an account?{" "}
          <Link href="/login" className="text-[var(--primary)] hover:underline font-medium transition-colors">Sign in</Link>
        </p>
      </div>
    </motion.div>
  );
}
