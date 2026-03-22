"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { LayoutDashboard, Clock, MessageSquare, FileText, Target, Settings, Plus } from "lucide-react";

const tabs = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/dashboard/log", label: "Log", icon: Clock },
  { href: "/dashboard/insights", label: "AI", icon: MessageSquare },
  { href: "/dashboard/reports", label: "Reports", icon: FileText },
  { href: "/dashboard/goals", label: "Goals", icon: Target },
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-sidebar/95 backdrop-blur-2xl border-t border-sidebar-border safe-area-inset-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href || (tab.href !== "/dashboard" && pathname.startsWith(tab.href));
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1.5 text-[10px] font-medium transition-all relative rounded-xl press-effect",
                isActive ? "text-cyan-400" : "text-muted-foreground"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="mobile-tab-indicator"
                  className="absolute -top-px left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-full bg-gradient-to-r from-cyan-400 to-blue-400"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <tab.icon className={cn(
                "w-5 h-5 transition-all",
                isActive && "drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]"
              )} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
