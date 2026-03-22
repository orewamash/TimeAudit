import Link from "next/link";
import { Check, Crown, Zap, ArrowRight, Clock } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Perfect for getting started",
    features: [
      "30-day history",
      "3 custom categories",
      "Basic dashboard",
      "Weekly email digest",
      "5 AI classifications/day",
    ],
    cta: "Get Started",
  },
  {
    name: "Pro",
    price: "$9",
    period: "/month",
    description: "For serious productivity enthusiasts",
    features: [
      "Unlimited history",
      "Unlimited categories",
      "AI Chat with Tempo",
      "Weekly AI reports",
      "Goal tracking & streaks",
      "PDF export",
      "Unlimited classifications",
      "Priority support",
    ],
    cta: "Start Free Trial",
    highlighted: true,
  },
  {
    name: "Teams",
    price: "$15",
    period: "/user/mo",
    description: "For teams that value productivity",
    features: [
      "Everything in Pro",
      "Team dashboard",
      "Manager view & analytics",
      "Shared team goals",
      "Slack integration",
      "SSO (Google, Okta)",
      "Dedicated support",
    ],
    cta: "Contact Sales",
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">TimeAudit</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign in</Link>
            <Link href="/signup" className="text-sm px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:from-cyan-400 hover:to-blue-400 shadow-lg shadow-cyan-500/20 transition-all">
              Start Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Header */}
      <div className="max-w-4xl mx-auto px-4 pt-16 pb-12 text-center">
        <h1 className="text-4xl font-bold text-foreground mb-4">Simple, transparent pricing</h1>
        <p className="text-lg text-muted-foreground">Start for free. Upgrade when you&apos;re ready.</p>
      </div>

      {/* Plans */}
      <div className="max-w-5xl mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <div key={plan.name} className={`bg-card border rounded-2xl p-6 flex flex-col ${plan.highlighted ? "border-cyan-500/50 shadow-xl shadow-cyan-500/10 relative scale-[1.02]" : "border-border"}`}>
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-xs font-medium px-3 py-1 rounded-full flex items-center gap-1">
                    <Crown className="w-3 h-3" /> Most Popular
                  </span>
                </div>
              )}
              <h3 className="text-xl font-semibold text-foreground">{plan.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>
              <div className="flex items-baseline gap-1 mt-4 mb-6">
                <span className="text-4xl font-bold text-foreground">{plan.price}</span>
                <span className="text-sm text-muted-foreground">{plan.period}</span>
              </div>
              <ul className="space-y-3 flex-1 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm">
                    <Check className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span className="text-foreground">{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/signup" className={`text-center py-3 rounded-xl text-sm font-semibold transition-all ${plan.highlighted ? "bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-400 hover:to-blue-400 shadow-lg shadow-cyan-500/20" : "bg-muted text-foreground hover:bg-muted/80 border border-border"}`}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
