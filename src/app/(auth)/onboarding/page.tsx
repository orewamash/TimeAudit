"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Clock, Target, Palette, ArrowRight, Check } from "lucide-react";

const steps = ["Timezone", "Goals", "Category"];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [workStart, setWorkStart] = useState(9);
  const [workEnd, setWorkEnd] = useState(17);
  const [deepWorkTarget, setDeepWorkTarget] = useState(180);

  function handleComplete() {
    // In real app, this calls POST /api/onboarding/complete
    window.location.href = "/dashboard";
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Clock className="w-6 h-6 text-white" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-foreground">Set up your workspace</h1>
        <p className="text-muted-foreground mt-1 text-sm">Just a few quick steps to personalize your experience</p>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-6">
        {steps.map((s, i) => (
          <div key={s} className="flex-1">
            <div className={`h-1.5 rounded-full transition-all ${i <= step ? "bg-gradient-to-r from-cyan-500 to-blue-500" : "bg-muted"}`} />
            <p className={`text-xs mt-1 ${i <= step ? "text-cyan-400" : "text-muted-foreground"}`}>{s}</p>
          </div>
        ))}
      </div>

      {/* Step 1: Timezone */}
      {step === 0 && (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground">Your Timezone</label>
            <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full mt-1 h-10 px-3 rounded-lg bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50">
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground">Work starts at</label>
              <input type="number" value={workStart} onChange={(e) => setWorkStart(+e.target.value)} min={0} max={23} className="w-full mt-1 h-10 px-3 rounded-lg bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Work ends at</label>
              <input type="number" value={workEnd} onChange={(e) => setWorkEnd(+e.target.value)} min={0} max={23} className="w-full mt-1 h-10 px-3 rounded-lg bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50" />
            </div>
          </div>
          <Button onClick={() => setStep(1)} className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-400 hover:to-blue-400 shadow-lg shadow-cyan-500/20">
            Next <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      )}

      {/* Step 2: Deep Work Goal */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="text-center">
            <Target className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
            <p className="text-sm text-foreground mb-1">Set your daily deep work target</p>
            <p className="text-4xl font-bold text-foreground">{Math.floor(deepWorkTarget / 60)}h {deepWorkTarget % 60 > 0 ? `${deepWorkTarget % 60}m` : ""}</p>
          </div>
          <input
            type="range"
            min={60} max={480} step={30}
            value={deepWorkTarget}
            onChange={(e) => setDeepWorkTarget(+e.target.value)}
            className="w-full accent-cyan-500"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>1h</span>
            <span>8h</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(0)} className="flex-1 border-border">Back</Button>
            <Button onClick={() => setStep(2)} className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-400 hover:to-blue-400 shadow-lg shadow-cyan-500/20">
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: First Category */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="text-center">
            <Palette className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
            <p className="text-sm text-foreground mb-4">Create a custom category (optional)</p>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Category Name</label>
            <input placeholder="e.g. Side Project" className="w-full mt-1 h-10 px-3 rounded-lg bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 placeholder:text-muted-foreground" />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Color</label>
            <div className="flex gap-2 mt-2">
              {["#22d3ee", "#38bdf8", "#a78bfa", "#2dd4bf", "#fbbf24", "#f87171", "#818cf8", "#ec4899"].map((c) => (
                <button key={c} className="w-8 h-8 rounded-full border-2 border-transparent hover:border-white/50 transition-all" style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setStep(1)} className="flex-1 border-border">Back</Button>
            <Button onClick={handleComplete} className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-500 text-white hover:from-cyan-400 hover:to-blue-400 shadow-lg shadow-cyan-500/20">
              <Check className="w-4 h-4 mr-2" /> Start Tracking
            </Button>
          </div>
          <button onClick={handleComplete} className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors">
            Skip for now →
          </button>
        </div>
      )}
    </div>
  );
}
