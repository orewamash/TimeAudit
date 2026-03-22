"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  Clock,
  MessageSquare,
  FileText,
  Target,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Zap,
  Sparkles,
  Trophy,
} from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import { useState } from "react";
import SplitText from "../special/SplitText";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, badge: null },
  { href: "/dashboard/log", label: "Log Time", icon: Clock, badge: null },
  { href: "/dashboard/insights", label: "AI Insights", icon: MessageSquare, badge: "AI" },
  { href: "/dashboard/reports", label: "Reports", icon: FileText, badge: null },
  { href: "/dashboard/goals", label: "Goals", icon: Target, badge: "3" },
  { href: "/dashboard/scoring", label: "Scoring Rules", icon: Trophy, badge: "New" },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, badge: null },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col h-screen bg-[var(--surface-1)]/95 backdrop-blur-xl border-r border-[var(--border)] transition-all duration-300 sticky top-0 relative z-40",
        collapsed ? "w-[72px]" : "w-64"
      )}
    >
      {/* Ambient glow at top */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-24 bg-[var(--primary)]/10 rounded-full blur-[40px] pointer-events-none" />
      
      {/* Logo */}
      <div className="h-[72px] flex items-center gap-3 px-4 relative">
        <motion.div
          whileHover={{ rotate: 15, scale: 1.05 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#6EE7B7] flex items-center justify-center flex-shrink-0 shadow-lg shadow-[var(--primary)]/20"
        >
          <Clock className="w-5 h-5 text-[var(--surface-0)]" />
        </motion.div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex items-center"
            >
              <span className="text-xl font-bold tracking-tight text-[var(--foreground)]">Time<span className="gradient-text">Audit</span></span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-hide mt-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-300 group relative",
                isActive
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute inset-0 bg-[var(--primary)]/10 border border-[var(--primary)]/20 rounded-xl"
                  initial={false}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              
              <div className="relative z-10 flex items-center justify-center">
                <item.icon className={cn("w-5 h-5 transition-colors duration-300", isActive ? "text-[var(--primary)]" : "group-hover:text-[var(--foreground)]")} />
              </div>
              
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className="flex-1 relative z-10 overflow-hidden whitespace-nowrap"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              
              {!collapsed && item.badge && (
                <motion.span 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={cn(
                    "relative z-10 text-[9px] uppercase px-1.5 py-0.5 rounded-full font-bold tracking-wider",
                    item.badge === "AI" ? "bg-[#A78BFA]/15 text-[#A78BFA]" : "bg-[var(--surface-3)] text-[var(--foreground)]"
                  )}
                >
                  {item.badge}
                </motion.span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* AI Status Card */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mx-4 mb-4 p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] relative overflow-hidden group">
              {/* shimmer effect on hover */}
              <div className="absolute inset-0 translate-x-[-100%] group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent z-0" />
              
              <div className="relative z-10 flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-[#A78BFA]" />
                <span className="text-xs font-semibold text-[var(--foreground)] tracking-wide uppercase">AI Active</span>
              </div>
              <p className="relative z-10 text-xs text-[var(--muted-foreground)] leading-relaxed">
                Analyzing your deep work patterns for the weekly report.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom */}
      <div className="p-3 border-t border-[var(--border)] space-y-1">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-[var(--muted-foreground)] hover:bg-[var(--surface-2)] hover:text-[var(--foreground)] transition-all w-full group"
        >
          <div className="w-5 h-5 flex items-center justify-center transition-transform duration-300">
            {collapsed ? <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5" /> : <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5" />}
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-medium whitespace-nowrap">
                Collapse
              </motion.span>
            )}
          </AnimatePresence>
        </button>
        <form action={signOut}>
          <button
            type="submit"
            className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-[var(--muted-foreground)] hover:bg-[#F87171]/10 hover:text-[#F87171] transition-all w-full"
          >
            <LogOut className="w-5 h-5" />
            <AnimatePresence>
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-medium whitespace-nowrap">
                  Log out
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </form>
      </div>
    </aside>
  );
}
