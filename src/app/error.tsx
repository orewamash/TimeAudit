"use client";

import { useEffect } from "react";
import { motion } from "motion/react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface-0)] p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full text-center"
      >
        <div className="w-20 h-20 mx-auto rounded-2xl bg-[#F87171]/10 border border-[#F87171]/20 flex items-center justify-center mb-6">
          <AlertTriangle className="w-10 h-10 text-[#F87171]" />
        </div>

        <h1 className="text-2xl font-bold text-[var(--foreground)] mb-3 tracking-tight">
          Something went wrong
        </h1>
        <p className="text-sm text-[var(--muted-foreground)] mb-8 leading-relaxed">
          An unexpected error occurred. This has been logged and we&apos;re looking into it.
        </p>

        <button
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold text-sm hover:opacity-90 transition-all press-effect shadow-[0_0_20px_rgba(139,172,255,0.2)]"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>

        <p className="text-xs text-[var(--muted-foreground)] mt-6 opacity-60">
          Error ID: {error?.digest || "unknown"}
        </p>
      </motion.div>
    </div>
  );
}
