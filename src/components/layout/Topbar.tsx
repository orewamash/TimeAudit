"use client";

import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Bell, Search, Command, X, ArrowRight, FileText, Sparkles } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import SplitText from "../special/SplitText";
import { AppNotification, getNotifications, markAllNotificationsRead } from "@/lib/notifications";

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/log": "Log Time",
  "/dashboard/insights": "AI Insights",
  "/dashboard/reports": "Reports",
  "/dashboard/goals": "Goals",
  "/dashboard/settings": "Settings",
  "/dashboard/settings/categories": "Categories",
  "/dashboard/settings/billing": "Billing",
};

const pageDescriptions: Record<string, string> = {
  "/dashboard": "Your daily productivity overview",
  "/dashboard/log": "Log and track your activities",
  "/dashboard/insights": "Chat with your AI time coach",
  "/dashboard/reports": "AI-generated weekly insights",
  "/dashboard/goals": "Track your daily & weekly targets",
  "/dashboard/settings": "Manage your account preferences",
  "/dashboard/settings/categories": "Customize activity categories",
  "/dashboard/settings/billing": "Manage your subscription",
};

export default function Topbar() {
  const pathname = usePathname();
  const title = pageTitles[pathname] || "Dashboard";
  const description = pageDescriptions[pathname] || "";
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [time, setTime] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const [notificationsList, setNotificationsList] = useState<AppNotification[]>([]);
  
  useEffect(() => {
    const fetchNotifs = () => setNotificationsList(getNotifications().reverse());
    fetchNotifs();
    window.addEventListener("timeaudit_notify", fetchNotifs);
    return () => window.removeEventListener("timeaudit_notify", fetchNotifs);
  }, []);

  const unreadCount = notificationsList.filter(n => !n.read).length;

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }));
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowSearch(prev => !prev);
      }
      if (e.key === "Escape") setShowSearch(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (showSearch) {
      setTimeout(() => searchRef.current?.focus(), 100);
    }
  }, [showSearch]);

  return (
    <>
      <header className="h-[72px] border-b border-[var(--border)] bg-[var(--surface-0)]/90 backdrop-blur-xl flex items-center justify-between px-6 sticky top-0 z-30">
        <div key={title} className="flex flex-col justify-center h-full">
          <h1 className="text-xl font-bold tracking-tight text-[var(--foreground)]">{title}</h1>
          {description && (
            <motion.p 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
              className="text-xs text-[var(--muted-foreground)] hidden sm:block">
              {description}
            </motion.p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Live time */}
          <span className="hidden lg:flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] px-3 py-1.5 rounded-full bg-[var(--surface-1)] border border-[var(--border)] font-mono">
            {time}
          </span>

          {/* Search Button */}
          <button
            onClick={() => setShowSearch(true)}
            className="h-10 flex items-center gap-2 px-3 sm:px-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-2)] transition-all group"
          >
            <Search className="w-4 h-4 group-hover:text-[var(--primary)] transition-colors" />
            <span className="hidden sm:inline text-sm font-medium">Search</span>
            <div className="hidden sm:flex items-center gap-0.5 ml-2 opacity-60 group-hover:opacity-100 transition-opacity">
              <kbd className="flex items-center justify-center p-1 rounded bg-[var(--surface-3)] border border-[var(--border)] text-[10px] font-mono leading-none h-5 min-w-[20px]">
                <Command className="w-2.5 h-2.5" />
              </kbd>
              <kbd className="flex items-center justify-center p-1 rounded bg-[var(--surface-3)] border border-[var(--border)] text-[10px] font-mono leading-none h-5 min-w-[20px]">
                K
              </kbd>
            </div>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => { 
                setShowNotifications(!showNotifications); 
                setShowProfile(false); 
                if (!showNotifications && unreadCount > 0) markAllNotificationsRead();
              }}
              className={`w-10 h-10 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--surface-2)] transition-all relative group ${showNotifications ? 'bg-[var(--surface-2)] text-[var(--foreground)] ring-2 ring-[var(--primary)]/20' : ''}`}
            >
              <Bell className="w-4 h-4 group-hover:text-[#FBBF24] transition-colors" />
              {unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#FBBF24] shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
              )}
            </button>
            <AnimatePresence>
              {showNotifications && (
                <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-3 w-80 bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden z-50">
                  <div className="p-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-2)]/50">
                    <h3 className="font-bold text-[var(--foreground)]">Notifications</h3>
                    {unreadCount > 0 && <span className="text-xs bg-[#FBBF24]/20 text-[#FBBF24] px-2 py-0.5 rounded-full font-bold">{unreadCount} New</span>}
                  </div>
                  <div className="p-4 flex flex-col gap-3 max-h-[300px] overflow-y-auto">
                    {notificationsList.length === 0 ? (
                      <p className="text-sm text-[var(--muted-foreground)] text-center py-4">No notifications yet.</p>
                    ) : (
                      notificationsList.map(notif => (
                        <div key={notif.id} className={`flex gap-3 items-start border-l-2 pl-3 py-1 ${notif.type === 'warning' || notif.type === 'error' ? 'border-[#F87171]' : notif.type === 'success' ? 'border-[#6EE7B7]' : 'border-[#FBBF24]'}`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${notif.type === 'warning' || notif.type === 'error' ? 'bg-[#F87171]/10 text-[#F87171]' : notif.type === 'success' ? 'bg-[#6EE7B7]/10 text-[#6EE7B7]' : 'bg-[#FBBF24]/10 text-[#FBBF24]'}`}>
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[var(--foreground)]">{notif.title}</p>
                            <p className="text-xs text-[var(--muted-foreground)] mt-0.5 leading-relaxed">{notif.message}</p>
                            <span className="text-[9px] text-[var(--muted-foreground)] font-mono opacity-60 mt-1 block">
                              {new Date(notif.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(notif.time).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Avatar / Profile */}
          <div className="relative">
            <div 
              onClick={() => { setShowProfile(!showProfile); setShowNotifications(false); }}
              className={`w-10 h-10 rounded-xl bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] p-[2px] cursor-pointer hover:shadow-lg hover:shadow-[#A78BFA]/20 transition-all ${showProfile ? 'ring-2 ring-[var(--primary)]/50 ring-offset-2 ring-offset-[var(--background)]' : ''}`}
            >
              <div className="w-full h-full rounded-[10px] bg-[var(--surface-0)] flex items-center justify-center text-xs font-bold text-[var(--foreground)]">
                ME
              </div>
            </div>
            
            <AnimatePresence>
              {showProfile && (
                <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-3 w-56 bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden z-50">
                  <div className="p-4 border-b border-[var(--border)] bg-[var(--surface-2)]/50">
                    <p className="text-sm font-bold text-[var(--foreground)]">My Account</p>
                    <p className="text-xs text-[var(--muted-foreground)]">Manage preferences</p>
                  </div>
                  <div className="p-2 flex flex-col">
                    <a href="/dashboard/settings" className="px-3 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-2)] rounded-lg transition-colors cursor-pointer">
                      Settings
                    </a>
                    <button onClick={() => { localStorage.removeItem("timeaudit_tour_completed_v2"); window.location.reload(); }} className="px-3 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-2)] rounded-lg text-left transition-colors">
                      Restart Welcome Tour
                    </button>
                    <div className="h-px w-full bg-[var(--border)] my-1" />
                    <form action="/api/auth/signout" method="POST">
                      <button type="submit" className="w-full px-3 py-2.5 text-sm font-medium text-[#F87171] hover:bg-[#F87171]/10 rounded-lg text-left transition-colors">
                        Log out
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[var(--surface-0)]/80 backdrop-blur-md flex items-start justify-center pt-[15vh] px-4"
            onClick={() => setShowSearch(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", damping: 25, stiffness: 400 }}
              className="w-full max-w-2xl bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border)] bg-[var(--surface-2)]/50">
                <Search className="w-5 h-5 text-[var(--primary)]" />
                <input
                  ref={searchRef}
                  placeholder="What are you looking for?"
                  className="flex-1 bg-transparent text-lg text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none"
                />
                <button onClick={() => setShowSearch(false)} className="p-1.5 rounded-lg bg-[var(--surface-3)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="p-4">
                <p className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider mb-3 px-3">Pages</p>
                <div className="flex flex-col gap-1">
                  {Object.entries(pageTitles).map(([href, label]) => (
                    <a
                      key={href}
                      href={href}
                      onClick={() => setShowSearch(false)}
                      className="group flex items-center justify-between px-3 py-3 rounded-xl hover:bg-[var(--surface-2)] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[var(--surface-3)] flex items-center justify-center group-hover:bg-[var(--primary)]/10 transition-colors">
                          <FileText className="w-4 h-4 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors" />
                        </div>
                        <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--muted-foreground)] opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </a>
                  ))}
                </div>
              </div>
              
              <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-2)]/50 flex items-center justify-center gap-6 text-[10px] text-[var(--muted-foreground)] font-mono">
                <span className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-3)] border border-[var(--border)]">↑</kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-3)] border border-[var(--border)]">↓</kbd>
                  to navigate
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-3)] border border-[var(--border)]">↵</kbd>
                  to open
                </span>
                <span className="flex items-center gap-1.5">
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-3)] border border-[var(--border)]">esc</kbd>
                  to close
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
