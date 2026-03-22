import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Clock } from "lucide-react";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex bg-[var(--surface-0)]">
      {/* Left panel — decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[var(--surface-1)] border-r border-[var(--border)]/40 items-center justify-center">
        {/* Orbs */}
        <div className="absolute w-[400px] h-[400px] rounded-full bg-[#8BACFF]/10 blur-[100px] top-1/4 left-1/4 animate-orb-drift" />
        <div className="absolute w-[300px] h-[300px] rounded-full bg-[#A78BFA]/8 blur-[80px] bottom-1/3 right-1/4 animate-orb-drift" style={{ animationDelay: "-4s" }} />
        
        <div className="relative z-10 max-w-md text-center px-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#8BACFF] to-[#6EE7B7] flex items-center justify-center shadow-lg shadow-[#8BACFF]/20">
              <Clock className="w-8 h-8 text-[var(--surface-0)]" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-[var(--foreground)] mb-3">TimeAudit</h2>
          <p className="text-[var(--muted-foreground)] leading-relaxed">
            AI-powered time intelligence. Log in plain English, get smart insights, and master your productivity.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4">
            {[
              { val: "10K+", label: "Users" },
              { val: "94%", label: "Accuracy" },
              { val: "4.8★", label: "Rating" },
            ].map((s, i) => (
              <div key={i} className="rounded-xl bg-[var(--surface-0)]/50 border border-[var(--border)]/40 p-3">
                <p className="text-lg font-bold text-[var(--foreground)]">{s.val}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#6EE7B7] flex items-center justify-center">
                <Clock className="w-5 h-5 text-[var(--surface-0)]" />
              </div>
              <span className="text-xl font-semibold text-[var(--foreground)]">TimeAudit</span>
            </Link>
          </div>
          <div className="rounded-2xl bg-[var(--surface-1)] border border-[var(--border)] p-8 backdrop-blur-xl">
            {children}
          </div>
          <p className="text-center text-xs text-[var(--muted-foreground)] mt-6">
            By continuing, you agree to our Terms and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
