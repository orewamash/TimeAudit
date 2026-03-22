"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import GlassSurface from "@/components/special/GlassSurface";
import { CreditCard, Check, Zap, Crown, Shield, ArrowRight, Clock, Star, Download, Sparkles, ArrowLeft } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    features: ["30-day history", "3 categories limit", "Basic dashboard analysis", "Weekly email digest"],
    current: true,
    icon: Clock,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/mo",
    features: ["Unlimited history forever", "Unlimited AI categories", "Tempo Chat Assistant", "Weekly reports generation", "Goal building & streaks", "Detailed PDF exports"],
    highlighted: true,
    icon: Star,
  },
  {
    name: "Teams",
    price: "$15",
    period: "/user",
    features: ["Everything in Pro", "Unified team dashboard", "Manager analytical view", "Shared team goals", "Slack integration", "SSO authentication"],
    icon: Shield,
  },
];

const invoices = [
  { date: "Mar 1, 2024", amount: "$0.00", status: "Free plan", id: "INV-001" },
  { date: "Feb 1, 2024", amount: "$0.00", status: "Free plan", id: "INV-002" },
];

export default function BillingPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <Link href="/dashboard/settings" className="text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] uppercase tracking-wider transition-colors flex items-center gap-1.5 mb-4 w-fit">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Settings
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[var(--foreground)] tracking-tight">Billing & Plan</h2>
            <p className="text-sm font-medium text-[var(--muted-foreground)] mt-2">Manage your subscription, modify plans, and check payment history.</p>
          </div>
          <div className="bg-[var(--surface-1)] border border-[#6EE7B7]/20 px-4 py-2 rounded-xl flex items-center gap-3 w-fit shadow-sm">
             <div className="w-2 h-2 rounded-full bg-[#6EE7B7] animate-pulse" />
             <div className="text-xs font-bold uppercase tracking-wider">
               Active: <span className="text-[#6EE7B7] ml-1">Free Tier</span>
             </div>
          </div>
        </div>
      </motion.div>

      {/* Plans Pricing */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        {plans.map((plan, i) => (
          <motion.div key={plan.name} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.1 }} className="h-full">
            <div className={`h-full p-6 md:p-8 rounded-3xl border transition-all relative flex flex-col ${
              plan.highlighted 
                ? "bg-[var(--surface-0)]/80 backdrop-blur-md border-[#8BACFF]/40 shadow-[0_0_30px_rgba(139,172,255,0.15)] ring-1 ring-[#8BACFF]/20" 
                : "bg-[var(--surface-1)] border-[var(--border)] hover:border-[var(--primary)]/20"
            }`}>
              {plan.highlighted && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                  <div className="bg-gradient-to-r from-[#8BACFF] to-[#A78BFA] text-white text-[11px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg shadow-[#8BACFF]/30">
                    <Crown className="w-3.5 h-3.5" /> Recommended
                  </div>
                </div>
              )}
              
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                  plan.highlighted ? "bg-[#8BACFF]/10 border-[#8BACFF]/20 text-[#8BACFF]" : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted-foreground)]"
                }`}>
                  <plan.icon className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-[var(--foreground)] tracking-tight">{plan.name}</h3>
              </div>
              
              <div className="flex items-baseline gap-1 mb-6 border-b border-[var(--border)] pb-6">
                <span className="text-4xl font-bold tracking-tighter text-[var(--foreground)]">{plan.price}</span>
                <span className="text-sm font-bold text-[var(--muted-foreground)] uppercase tracking-wider ml-1">{plan.period}</span>
              </div>
              
              <div className="flex-1">
                <p className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider mb-4 opacity-70">Features included:</p>
                <ul className="space-y-4 mb-8">
                  {plan.features.map((f, j) => (
                    <li key={j} className="flex items-start gap-3">
                      <div className={`mt-0.5 flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center ${
                        plan.highlighted ? "bg-[#8BACFF]/20" : "bg-[var(--surface-3)]"
                      }`}>
                        <Check className={`w-2.5 h-2.5 ${plan.highlighted ? "text-[#8BACFF]" : "text-[var(--foreground)]"}`} />
                      </div>
                      <span className="text-sm font-medium text-[var(--foreground)] opacity-90 leading-tight">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="pt-2 mt-auto">
                {plan.current ? (
                  <Button disabled className="w-full h-12 bg-[var(--surface-2)] text-[var(--muted-foreground)] font-bold rounded-xl border border-[var(--border)] uppercase tracking-wider text-xs">
                    Current Plan
                  </Button>
                ) : (
                  <Button className={`w-full h-12 font-bold rounded-xl text-sm press-effect uppercase tracking-wider text-xs ${
                    plan.highlighted 
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 shadow-[0_0_15px_rgba(139,172,255,0.3)]" 
                      : "bg-[var(--surface-2)] text-[var(--foreground)] border border-[var(--border)] hover:bg-[var(--surface-3)]"
                  }`}>
                    {plan.highlighted ? (
                      <span className="flex items-center justify-center gap-2">
                        <Sparkles className="w-4 h-4" /> Go Pro
                      </span>
                    ) : "Contact Sales"}
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 align-start items-start">
        {/* Usage Analytics */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="h-full">
          <GlassSurface className="p-6 md:p-8 h-full">
            <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider mb-6">Current Cycle Usage</h3>
            <div className="space-y-6">
              {[
                { label: "AI Processed Entries", used: 85, total: 100, pct: 85, color: "bg-[#8BACFF]" },
                { label: "Active Categories", used: 3, total: 3, pct: 100, color: "bg-[#FBBF24]" },
                { label: "Dashboard Exports", used: 0, total: 1, pct: 0, color: "bg-[#A78BFA]" },
              ].map((usageStat, k) => (
                <div key={k}>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-xs font-bold text-[var(--foreground)] pl-0.5">{usageStat.label}</span>
                    <span className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider">
                      {usageStat.used} / {usageStat.total}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-3)] overflow-hidden shadow-inner flex">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${usageStat.pct}%` }} transition={{ duration: 1, delay: 0.5 + k * 0.1, ease: "easeOut" }}
                       className={`h-full ${usageStat.pct >= 100 ? "bg-[#F87171]" : usageStat.color}`} 
                    />
                  </div>
                  {usageStat.pct >= 100 && (
                    <p className="text-[10px] uppercase font-bold text-[#F87171] mt-1.5 pl-0.5 tracking-wider">Limit reached. Upgrade to unlock.</p>
                  )}
                </div>
              ))}
            </div>
          </GlassSurface>
        </motion.div>

        {/* Invoice History */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="h-full">
          <GlassSurface className="p-6 md:p-8 h-full flex flex-col">
            <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider mb-6">Invoice History</h3>
            <div className="space-y-3 flex-1">
              {invoices.length > 0 ? invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] hover:border-[#8BACFF]/20 transition-all group">
                  <div>
                    <p className="text-sm font-bold text-[var(--foreground)]">{inv.date}</p>
                    <p className="text-[11px] font-mono font-medium text-[var(--muted-foreground)] flex items-center gap-2 mt-0.5 block">
                      {inv.id} • {inv.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-base font-bold text-[var(--foreground)] tracking-tight">{inv.amount}</span>
                    <button className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--surface-0)] border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[#8BACFF] hover:border-[#8BACFF]/30 transition-all shadow-sm">
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )) : (
                <div className="flex flex-col items-center justify-center h-full text-[var(--muted-foreground)] py-10">
                  <CreditCard className="w-8 h-8 mb-3 opacity-20" />
                  <p className="text-sm font-bold uppercase tracking-wider opacity-60">No invoices yet</p>
                </div>
              )}
            </div>
          </GlassSurface>
        </motion.div>
      </div>
    </div>
  );
}
