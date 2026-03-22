"use client";

import Link from "next/link";
import { motion } from "motion/react";
import SplitText from "@/components/special/SplitText";
import TextType from "@/components/special/TextType";
import GlassSurface from "@/components/special/GlassSurface";
import ReflectiveCard from "@/components/special/ReflectiveCard";
import CountUp from "@/components/special/CountUp";
import {
  Clock, Brain, BarChart3, Target, Zap, Shield, ArrowRight,
  Sparkles, Star, CheckCircle2, ChevronRight, Layers, TrendingUp,
  MessageSquare, PieChart, Timer, Bot
} from "lucide-react";

/* ---- data ---- */
const stats = [
  { value: 10000, suffix: "+", label: "Active Users" },
  { value: 2.3, suffix: "M", decimals: 1, label: "Hours Tracked" },
  { value: 94, suffix: "%", label: "AI Accuracy" },
  { value: 4.8, suffix: "★", decimals: 1, label: "App Rating" },
];

const features = [
  { icon: MessageSquare, title: "Natural Language Logging", desc: "Just type what you did — our AI handles classification, duration detection, and tagging automatically.", color: "#8BACFF" },
  { icon: Brain, title: "AI-Powered Insights", desc: "Get personalized productivity coaching. Tempo learns your patterns and suggests improvements.", color: "#A78BFA" },
  { icon: PieChart, title: "Visual Reports", desc: "Beautiful breakdowns by category, trends over time, and exportable weekly/monthly reports.", color: "#6EE7B7" },
  { icon: Target, title: "Smart Goals", desc: "Set directional goals — spend more on learning, less on distractions. Track streaks and progress.", color: "#FBBF24" },
  { icon: Timer, title: "Real-time Tracking", desc: "Live activity tracking with smart reminders. Never forget to log your most productive hours.", color: "#F472B6" },
];

const steps = [
  { step: "01", title: "Log naturally", desc: "Type 'worked on dashboard for 2 hours' — that's it. No timers, no forms.", icon: Clock },
  { step: "02", title: "AI classifies", desc: "Tempo auto-categorises, detects duration and mood, and assigns a confidence score.", icon: Brain },
  { step: "03", title: "Get insights", desc: "See trends, receive coaching, and hit your goals with AI-powered nudges.", icon: TrendingUp },
];

const testimonials = [
  { name: "Sarah K.", role: "Product Designer", text: "TimeAudit completely changed how I understand my work patterns. The AI insights are scarily accurate.", avatar: "SK" },
  { name: "James L.", role: "Software Engineer", text: "Finally a time tracker that doesn't feel like a chore. Just type and go — it's brilliant.", avatar: "JL" },
  { name: "Priya M.", role: "Founder & CEO", text: "We rolled this out to the entire team. Productivity visibility went from 0 to 100 overnight.", avatar: "PM" },
  { name: "Alex T.", role: "Freelancer", text: "The natural language input is a game-changer. I've tried every time tracker — this is the one.", avatar: "AT" },
  { name: "Maria S.", role: "Data Analyst", text: "The reports and insights are beautiful and actionable. My work-life balance has genuinely improved.", avatar: "MS" },
  { name: "David R.", role: "Engineering Manager", text: "Tempo's coaching nudges helped me reclaim 5+ hours per week. Worth every penny.", avatar: "DR" },
];

const plans = [
  { name: "Free", price: "$0", period: "/forever", features: ["5 entries/day", "Basic categories", "7-day history", "Community support"], cta: "Get Started", highlight: false },
  { name: "Pro", price: "$12", period: "/month", features: ["Unlimited entries", "AI insights & coaching", "Full history & exports", "Priority support", "Custom categories", "Goal tracking"], cta: "Start Free Trial", highlight: true },
  { name: "Team", price: "$29", period: "/month", features: ["Everything in Pro", "Team dashboard", "Admin controls", "API access", "SSO integration", "Dedicated support"], cta: "Contact Sales", highlight: false },
];

/* ---- fade variants ---- */
const fadeUp = { hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0 } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.1 } } };

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--surface-0)] overflow-hidden">
      {/* ===== NAV ===== */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-[var(--border)]/40 bg-[var(--surface-0)]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#8BACFF] to-[#6EE7B7] flex items-center justify-center">
              <Clock className="w-4 h-4 text-[var(--surface-0)]" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-[var(--foreground)]">Time<span className="gradient-text">Audit</span></span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">How it Works</a>
            <a href="#pricing" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors px-4 py-2">Log in</Link>
            <Link href="/signup" className="text-sm font-medium bg-[var(--primary)] text-[var(--primary-foreground)] px-5 py-2 rounded-full hover:opacity-90 transition-opacity press-effect">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section className="relative pt-32 pb-20 md:pt-44 md:pb-32">
        {/* Ambient orbs */}
        <div className="orb w-[500px] h-[500px] bg-[#8BACFF]/15 top-0 left-1/4 animate-orb-drift" />
        <div className="orb w-[400px] h-[400px] bg-[#A78BFA]/10 top-20 right-1/4 animate-orb-drift" style={{ animationDelay: "-3s" }} />
        <div className="orb w-[300px] h-[300px] bg-[#6EE7B7]/8 bottom-0 left-1/3 animate-orb-drift" style={{ animationDelay: "-6s" }} />

        <div className="max-w-5xl mx-auto px-6 text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--muted-foreground)] mb-8">
            <Sparkles className="w-3.5 h-3.5 text-[var(--primary)]" />
            Powered by AI intelligence
          </motion.div>

          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-6">
            <SplitText text="Know where your" className="text-[var(--foreground)]" />
            <br />
            <SplitText text="time " delay={0.4} className="text-[var(--foreground)]" />
            <span className="gradient-text">
              <TextType texts={["actually goes", "really matters", "creates impact"]} />
            </span>
          </h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.8 }}
            className="text-lg md:text-xl text-[var(--muted-foreground)] max-w-2xl mx-auto mb-10 leading-relaxed">
            Log your day in plain English. Our AI classifies, tracks, and coaches you
            to spend time on what truly matters.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup"
              className="group flex items-center gap-2 px-8 py-3.5 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold text-base hover:shadow-[0_0_30px_rgba(139,172,255,0.3)] transition-all press-effect">
              Start Free Trial
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a href="#how-it-works"
              className="flex items-center gap-2 px-8 py-3.5 rounded-full border border-[var(--border)] text-[var(--foreground)] font-medium text-base hover:bg-[var(--surface-2)] transition-colors press-effect">
              See how it works
            </a>
          </motion.div>

          {/* Dashboard preview card */}
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="mt-16 md:mt-20">
            <ReflectiveCard className="rounded-2xl border border-[var(--border)] max-w-4xl mx-auto">
              <div className="bg-[var(--surface-1)] rounded-2xl p-1">
                <div className="rounded-xl bg-[var(--surface-0)] border border-[var(--border)]/50 p-6">
                  {/* Fake dashboard header */}
                  <div className="flex items-center gap-2 mb-6">
                    <div className="w-3 h-3 rounded-full bg-red-500/60" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                    <div className="w-3 h-3 rounded-full bg-green-500/60" />
                    <div className="flex-1 mx-4 h-6 rounded-lg bg-[var(--surface-2)]" />
                  </div>
                  {/* Fake dashboard content */}
                  <div className="grid grid-cols-4 gap-3 mb-4">
                    {["#8BACFF", "#6EE7B7", "#A78BFA", "#FBBF24"].map((c, i) => (
                      <div key={i} className="rounded-xl bg-[var(--surface-1)] p-4 border border-[var(--border)]/30">
                        <div className="w-8 h-8 rounded-lg mb-3" style={{ background: `${c}20` }}>
                          <div className="w-full h-full rounded-lg flex items-center justify-center">
                            <div className="w-4 h-4 rounded" style={{ background: c }} />
                          </div>
                        </div>
                        <div className="h-3 rounded bg-[var(--surface-2)] w-2/3 mb-2" />
                        <div className="h-5 rounded bg-[var(--surface-2)] w-1/2" />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 rounded-xl bg-[var(--surface-1)] p-4 h-32 border border-[var(--border)]/30">
                      <div className="flex items-end gap-1 h-full pt-4">
                        {[40, 65, 45, 80, 55, 70, 90, 60, 75, 85, 50, 95].map((h, i) => (
                          <div key={i} className="flex-1 rounded-t" style={{ height: `${h}%`, background: `linear-gradient(to top, #8BACFF40, #8BACFF${Math.min(h + 20, 99)})` }} />
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[var(--surface-1)] p-4 h-32 border border-[var(--border)]/30 flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full border-4 border-[#8BACFF]/30 flex items-center justify-center">
                        <div className="w-16 h-16 rounded-full border-4 border-[#6EE7B7]/40 flex items-center justify-center">
                          <span className="text-xs text-[var(--muted-foreground)]">87%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </ReflectiveCard>
          </motion.div>
        </div>
      </section>

      {/* ===== STATS STRIP ===== */}
      <section className="border-y border-[var(--border)]/40 bg-[var(--surface-1)]/50 py-12">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((s, i) => (
              <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                transition={{ delay: i * 0.1 }}
                className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-[var(--foreground)] mb-1">
                  <CountUp to={s.value} suffix={s.suffix} decimals={s.decimals || 0} />
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURES BENTO ===== */}
      <section id="features" className="py-24 md:py-32">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-16">
            <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              className="text-sm font-medium text-[var(--primary)] mb-3 tracking-wider uppercase">Features</motion.p>
            <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              transition={{ delay: 0.1 }}
              className="text-3xl md:text-5xl font-bold text-[var(--foreground)] mb-4">
              Everything you need to<br /><span className="gradient-text">master your time</span>
            </motion.h2>
            <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              transition={{ delay: 0.2 }}
              className="text-[var(--muted-foreground)] max-w-xl mx-auto">
              A complete time intelligence platform powered by AI that adapts to your unique work patterns.
            </motion.p>
          </div>

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={stagger}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, i) => (
              <motion.div key={i} variants={fadeUp}
                className={`group relative rounded-2xl bg-[var(--surface-1)] border border-[var(--border)] p-6 hover:border-[${f.color}]/30 interactive-card overflow-hidden ${i === 0 ? "lg:col-span-2 lg:row-span-1" : ""}`}>
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  style={{ background: `radial-gradient(circle at 30% 30%, ${f.color}08, transparent 70%)` }} />
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                    style={{ background: `${f.color}15` }}>
                    <f.icon className="w-6 h-6" style={{ color: f.color }} />
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--foreground)] mb-2">{f.title}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how-it-works" className="py-24 md:py-32 bg-[var(--surface-1)]/30">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              className="text-sm font-medium text-[var(--primary)] mb-3 tracking-wider uppercase">How it works</motion.p>
            <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              transition={{ delay: 0.1 }}
              className="text-3xl md:text-5xl font-bold text-[var(--foreground)]">
              Three steps to<br /><span className="gradient-text">time mastery</span>
            </motion.h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((s, i) => (
              <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }}
                variants={fadeUp} transition={{ delay: i * 0.15 }}>
                <GlassSurface className="p-8 h-full group hover:border-[var(--primary)]/20 transition-colors">
                  <span className="text-5xl font-bold text-[var(--primary)]/15 block mb-4 select-none">{s.step}</span>
                  <div className="w-12 h-12 rounded-xl bg-[var(--primary)]/10 flex items-center justify-center mb-4">
                    <s.icon className="w-6 h-6 text-[var(--primary)]" />
                  </div>
                  <h3 className="text-xl font-semibold text-[var(--foreground)] mb-2">{s.title}</h3>
                  <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">{s.desc}</p>
                </GlassSurface>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== AI CHAT PREVIEW ===== */}
      <section className="py-24 md:py-32">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                className="text-sm font-medium text-[var(--primary)] mb-3 tracking-wider uppercase">AI Assistant</motion.p>
              <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                transition={{ delay: 0.1 }}
                className="text-3xl md:text-4xl font-bold text-[var(--foreground)] mb-4">
                Meet <span className="gradient-text">Tempo</span>, your<br />productivity coach
              </motion.h2>
              <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                transition={{ delay: 0.2 }}
                className="text-[var(--muted-foreground)] mb-6 leading-relaxed">
                Ask questions about your patterns. Get personalized suggestions. Tempo analyses your data and delivers actionable insights in natural conversation.
              </motion.p>
              <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
                transition={{ delay: 0.3 }}
                className="flex flex-col gap-3">
                {["Pattern detection & anomaly alerts", "Personalized coaching nudges", "Natural language queries"].map((t, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-[var(--foreground)]">
                    <CheckCircle2 className="w-4 h-4 text-[#6EE7B7]" />
                    {t}
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              transition={{ delay: 0.2 }}>
              <GlassSurface className="p-6">
                <div className="space-y-4">
                  {/* User message */}
                  <div className="flex justify-end">
                    <div className="bg-[var(--primary)]/15 border border-[var(--primary)]/20 rounded-2xl rounded-br-md px-4 py-3 max-w-[80%]">
                      <p className="text-sm text-[var(--foreground)]">How did I spend my time this week?</p>
                    </div>
                  </div>
                  {/* AI response */}
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#8BACFF] to-[#A78BFA] flex items-center justify-center shrink-0 mt-1">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl rounded-bl-md px-4 py-3 max-w-[85%]">
                      <p className="text-sm text-[var(--foreground)] mb-2">Here&apos;s your weekly breakdown:</p>
                      <div className="space-y-2">
                        {[
                          { cat: "Deep Work", hrs: "18.5h", pct: 46, color: "#8BACFF" },
                          { cat: "Meetings", hrs: "8.2h", pct: 20, color: "#FBBF24" },
                          { cat: "Learning", hrs: "6.0h", pct: 15, color: "#A78BFA" },
                          { cat: "Admin", hrs: "4.3h", pct: 11, color: "#6EE7B7" },
                        ].map((item, i) => (
                          <div key={i}>
                            <div className="flex justify-between text-xs text-[var(--muted-foreground)] mb-1">
                              <span>{item.cat}</span>
                              <span>{item.hrs}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[var(--surface-1)]">
                              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${item.pct}%`, background: item.color }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-[#6EE7B7] mt-3 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" /> Deep work is up 12% from last week!
                      </p>
                    </div>
                  </div>
                </div>
              </GlassSurface>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className="py-24 md:py-32 bg-[var(--surface-1)]/30 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 mb-12 text-center">
          <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            className="text-3xl md:text-5xl font-bold text-[var(--foreground)] mb-4">
            Loved by <span className="gradient-text">thousands</span>
          </motion.h2>
          <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            transition={{ delay: 0.1 }}
            className="text-[var(--muted-foreground)]">See what our users are saying</motion.p>
        </div>
        {/* Marquee */}
        <div className="relative">
          <div className="flex gap-6 animate-marquee">
            {[...testimonials, ...testimonials].map((t, i) => (
              <div key={i} className="shrink-0 w-[350px] rounded-2xl bg-[var(--surface-1)] border border-[var(--border)] p-6 interactive-card">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <Star key={j} className="w-4 h-4 fill-[#FBBF24] text-[#FBBF24]" />
                  ))}
                </div>
                <p className="text-sm text-[var(--foreground)] mb-4 leading-relaxed">&quot;{t.text}&quot;</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--primary)]/15 flex items-center justify-center text-xs font-semibold text-[var(--primary)]">
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[var(--foreground)]">{t.name}</p>
                    <p className="text-xs text-[var(--muted-foreground)]">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Edge fades */}
          <div className="absolute top-0 left-0 h-full w-24 bg-gradient-to-r from-[var(--surface-0)] to-transparent pointer-events-none z-10" />
          <div className="absolute top-0 right-0 h-full w-24 bg-gradient-to-l from-[var(--surface-0)] to-transparent pointer-events-none z-10" />
        </div>
      </section>

      {/* ===== PRICING ===== */}
      <section id="pricing" className="py-24 md:py-32">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              className="text-sm font-medium text-[var(--primary)] mb-3 tracking-wider uppercase">Pricing</motion.p>
            <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
              transition={{ delay: 0.1 }}
              className="text-3xl md:text-5xl font-bold text-[var(--foreground)] mb-4">
              Simple, transparent <span className="gradient-text">pricing</span>
            </motion.h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan, i) => (
              <motion.div key={i} initial="hidden" whileInView="visible" viewport={{ once: true }}
                variants={fadeUp} transition={{ delay: i * 0.1 }}>
                <ReflectiveCard className={`rounded-2xl h-full ${plan.highlight ? "" : ""}`}>
                  <div className={`h-full rounded-2xl border p-8 flex flex-col ${plan.highlight ? "border-[var(--primary)]/40 bg-gradient-to-b from-[var(--primary)]/5 to-[var(--surface-1)]" : "border-[var(--border)] bg-[var(--surface-1)]"}`}>
                    {plan.highlight && (
                      <span className="self-start text-xs font-medium px-3 py-1 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] mb-4">
                        Most Popular
                      </span>
                    )}
                    <h3 className="text-lg font-semibold text-[var(--foreground)] mb-2">{plan.name}</h3>
                    <div className="flex items-baseline gap-1 mb-6">
                      <span className="text-4xl font-bold text-[var(--foreground)]">{plan.price}</span>
                      <span className="text-sm text-[var(--muted-foreground)]">{plan.period}</span>
                    </div>
                    <ul className="space-y-3 mb-8 flex-1">
                      {plan.features.map((f, j) => (
                        <li key={j} className="flex items-center gap-2 text-sm text-[var(--foreground)]">
                          <CheckCircle2 className="w-4 h-4 text-[#6EE7B7] shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <Link href="/signup"
                      className={`w-full text-center py-3 rounded-full font-medium text-sm transition-all press-effect ${plan.highlight ? "bg-[var(--primary)] text-[var(--primary-foreground)] hover:shadow-[0_0_30px_rgba(139,172,255,0.3)]" : "border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-2)]"}`}>
                      {plan.cta}
                    </Link>
                  </div>
                </ReflectiveCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA ===== */}
      <section className="py-24 md:py-32 relative">
        <div className="orb w-[600px] h-[600px] bg-[#8BACFF]/10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-orb-drift" />
        <div className="max-w-3xl mx-auto px-6 text-center relative z-10">
          <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            className="text-3xl md:text-5xl font-bold text-[var(--foreground)] mb-6">
            Ready to reclaim<br /><span className="gradient-text">your time?</span>
          </motion.h2>
          <motion.p initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            transition={{ delay: 0.1 }}
            className="text-[var(--muted-foreground)] mb-8 text-lg">
            Join 10,000+ people who've transformed their relationship with time.
          </motion.p>
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}
            transition={{ delay: 0.2 }}>
            <Link href="/signup"
              className="inline-flex items-center gap-2 px-10 py-4 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold text-lg hover:shadow-[0_0_40px_rgba(139,172,255,0.3)] transition-all press-effect">
              Start Your Free Trial
              <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="border-t border-[var(--border)]/40 bg-[var(--surface-1)]/30 py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#8BACFF] to-[#6EE7B7] flex items-center justify-center">
                  <Clock className="w-4 h-4 text-[var(--surface-0)]" />
                </div>
                <span className="text-lg font-semibold text-[var(--foreground)]">TimeAudit</span>
              </div>
              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                AI-powered time intelligence for people who care about where their hours go.
              </p>
            </div>
            {[
              { title: "Product", links: ["Features", "Pricing", "Changelog", "Roadmap"] },
              { title: "Company", links: ["About", "Blog", "Careers", "Contact"] },
              { title: "Legal", links: ["Privacy", "Terms", "Security", "GDPR"] },
            ].map((col, i) => (
              <div key={i}>
                <h4 className="text-sm font-semibold text-[var(--foreground)] mb-4">{col.title}</h4>
                <ul className="space-y-2.5">
                  {col.links.map((link, j) => (
                    <li key={j}>
                      <a href="#" className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">{link}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-[var(--border)]/40 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[var(--muted-foreground)]">© 2024 TimeAudit. All rights reserved.</p>
            <div className="flex items-center gap-6">
              {["Twitter", "GitHub", "Discord"].map((s, i) => (
                <a key={i} href="#" className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">{s}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
