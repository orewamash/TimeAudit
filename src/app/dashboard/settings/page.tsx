"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import GlassSurface from "@/components/special/GlassSurface";
import { User, Palette, CreditCard, Bell, ChevronRight, Globe, Moon, Keyboard, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

const settingsItems = [
  { href: "/dashboard/settings/billing", label: "Billing & Subscription", description: "Manage your Pro plan and payment methods", icon: CreditCard, color: "text-[#6EE7B7]", bgColor: "bg-[#6EE7B7]/10 border-[#6EE7B7]/20" },
];

const preferences = [
  { label: "Smart Notifications", description: "AI-timed nudges and email digests", icon: Bell, toggle: true, enabled: true },
  { label: "Dark Mode", description: "Apperance theme", icon: Moon, toggle: true, enabled: true },
  { label: "Language", description: "Interface language", icon: Globe, toggle: false, value: "English" },
  { label: "Welcome Tour", description: "Re-onboard with a guided walkthrough", icon: Sparkles, reload: true },
];

export default function SettingsPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [workStart, setWorkStart] = useState("9");
  const [workEnd, setWorkEnd] = useState("17");
  const [geminiKey, setGeminiKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch("/api/user/profile");
        const json = await res.json();
        if (json.data) {
          setFullName(json.data.full_name || "");
          setTimezone(json.data.timezone || "Asia/Kolkata");
          setWorkStart(String(json.data.work_start_hour ?? 9));
          setWorkEnd(String(json.data.work_end_hour ?? 17));
        }
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
    setGeminiKey(localStorage.getItem("user_gemini_key") || "");
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timezone,
          work_start_hour: parseInt(workStart) || 9,
          work_end_hour: parseInt(workEnd) || 17,
        }),
      });

      if (res.ok) {
        localStorage.setItem("user_gemini_key", geminiKey);
        toast.success("Settings saved successfully!");
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to save settings");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column - Profile & Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Profile Form */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <GlassSurface className="p-6 md:p-8">
              <div className="flex items-center gap-5 mb-8">
                <div className="relative">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center text-white text-3xl font-bold shadow-[0_0_20px_rgba(139,172,255,0.4)] relative z-10">
                    {fullName ? fullName.charAt(0).toUpperCase() : "T"}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[var(--surface-0)] to-transparent z-20 pointer-events-none rounded-b-2xl opacity-20" />
                  <button className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[var(--surface-0)] border border-[var(--border)] flex items-center justify-center text-[var(--foreground)] hover:bg-[var(--surface-2)] hover:text-[#8BACFF] transition-all z-30 shadow-md">
                    <User className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[var(--foreground)] tracking-tight">Personal Info</h3>
                  <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider mt-1">Update your basic profile</p>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 text-[var(--primary)] animate-spin" />
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Full Name</label>
                      <input value={fullName} onChange={e => setFullName(e.target.value)} className="w-full h-11 px-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]/50 focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all" />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Email</label>
                      <input value={email} disabled className="w-full h-11 px-4 rounded-xl bg-[var(--surface-0)] border border-[var(--border)] text-[var(--muted-foreground)] text-sm cursor-not-allowed opacity-70" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Timezone</label>
                      <div className="relative">
                        <select value={timezone} onChange={e => setTimezone(e.target.value)} className="appearance-none w-full h-11 px-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]/50 focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all cursor-pointer font-medium">
                          <option>Asia/Kolkata</option>
                          <option>America/New_York</option>
                          <option>Europe/London</option>
                          <option>America/Los_Angeles</option>
                          <option>Asia/Tokyo</option>
                        </select>
                        <ChevronRight className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] rotate-90 pointer-events-none" />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Working Hours</label>
                      <div className="flex items-center gap-2">
                        <input type="number" value={workStart} onChange={e => setWorkStart(e.target.value)} min="0" max="23" className="w-full h-11 px-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] text-center focus:outline-none focus:border-[var(--primary)]/50 font-mono focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all" />
                        <span className="text-[var(--muted-foreground)] text-xs font-bold uppercase">to</span>
                        <input type="number" value={workEnd} onChange={e => setWorkEnd(e.target.value)} min="0" max="23" className="w-full h-11 px-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] text-center focus:outline-none focus:border-[var(--primary)]/50 font-mono focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all" />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-6">
                    <label className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 flex items-center gap-1.5 pl-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" /> Personal Gemini API Key
                    </label>
                    <input type="password" value={geminiKey} onChange={e => setGeminiKey(e.target.value)} placeholder="AI Key is stored locally via BYOK" className="w-full h-11 px-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] focus:outline-none focus:border-[#A78BFA]/50 focus:ring-1 focus:ring-[#A78BFA]/50 text-sm transition-all shadow-inner" />
                    <p className="text-[10px] font-bold text-[var(--muted-foreground)] mt-2 italic px-1">If the global AI limits are exhausted, bringing your own key bypasses constraints.</p>
                  </div>

                  <div className="pt-4 border-t border-[var(--border)] mt-6">
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={handleSave}
                      disabled={saving}
                      className="h-11 px-6 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-bold text-sm shadow-[0_0_15px_rgba(139,172,255,0.2)] press-effect disabled:opacity-50"
                    >
                      {saving ? (
                        <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Saving...</span>
                      ) : "Save Changes"}
                    </motion.button>
                  </div>
                </div>
              )}
            </GlassSurface>
          </motion.div>
        </div>

        {/* Right Column - Navigation & Prefs */}
        <div className="lg:col-span-5 space-y-6">
          {/* Navigation Sub-pages Links */}
          <div className="space-y-4">
            {settingsItems.map((item, i) => (
              <motion.div key={item.href} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1 }}>
                <Link href={item.href} className="block group">
                  <div className="p-5 bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl transition-all hover:border-[var(--primary)]/30 group-hover:shadow-[0_0_20px_rgba(139,172,255,0.05)] flex items-center gap-5">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${item.bgColor} ${item.color} group-hover:scale-110 transition-transform`}>
                      <item.icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-base font-bold text-[var(--foreground)] group-hover:text-[var(--primary)] transition-colors">{item.label}</p>
                      <p className="text-xs font-medium text-[var(--muted-foreground)] mt-0.5 leading-relaxed">{item.description}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] group-hover:translate-x-1 transition-all" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          {/* Preferences */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <div className="bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl p-6">
              <h3 className="text-sm font-bold text-[var(--foreground)] uppercase tracking-wider mb-5">App Preferences</h3>
              <div className="space-y-2">
                {preferences.map((pref) => (
                  <div key={pref.label} className="flex items-center gap-4 py-3 border-b border-[var(--border)] last:border-0 last:pb-0">
                    <div className="w-10 h-10 rounded-xl bg-[var(--surface-2)] flex items-center justify-center text-[var(--foreground)] border border-[var(--border)]">
                      <pref.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[var(--foreground)] truncate">{pref.label}</p>
                      <p className="text-[11px] font-medium text-[var(--muted-foreground)] truncate">{pref.description}</p>
                    </div>
                    {pref.toggle ? (
                      <div className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative border ${pref.enabled ? 'bg-[#8BACFF]/20 border-[#8BACFF]/40' : 'bg-[var(--surface-3)] border-[var(--border)]'}`}>
                        <div className={`w-5 h-5 rounded-full shadow-md absolute top-0.5 transition-all ${pref.enabled ? 'left-[22px] bg-[#8BACFF]' : 'left-0.5 bg-[var(--foreground)]/50'}`} />
                      </div>
                    ) : pref.reload ? (
                      <button 
                        onClick={() => { localStorage.removeItem("timeaudit_tour_completed_v2"); window.location.href = "/dashboard"; }}
                        className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)] px-2.5 py-1.5 rounded-lg bg-[var(--primary)]/10 border border-[var(--primary)]/20 hover:bg-[var(--primary)]/20 transition-all"
                      >
                        Restart
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted-foreground)] px-2 py-1 rounded bg-[var(--surface-2)] border border-[var(--border)]">{pref.value}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Keyboard shortcuts snippet */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <div className="bg-[var(--surface-1)] border border-[var(--border)] rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Keyboard className="w-4 h-4 text-[#A78BFA]" />
                <h3 className="text-[11px] font-bold text-[var(--foreground)] uppercase tracking-wider">Fast Navigation</h3>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <span className="text-xs font-bold text-[var(--foreground)]">Command Palette</span>
                <div className="flex items-center gap-1">
                  <kbd className="px-2 py-1 flex items-center justify-center rounded-lg bg-[var(--surface-3)] border border-[var(--border)] text-xs font-mono font-bold text-[var(--foreground)] shadow-sm">⌘</kbd>
                  <kbd className="px-2 py-1 flex items-center justify-center rounded-lg bg-[var(--surface-3)] border border-[var(--border)] text-xs font-mono font-bold text-[var(--foreground)] shadow-sm">K</kbd>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
