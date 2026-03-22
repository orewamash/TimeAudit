"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import GlassSurface from "@/components/special/GlassSurface";
import { Palette, Plus, GripVertical, Trash2, ArrowLeft, Sparkles, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Category {
  id: string;
  name: string;
  slug: string;
  color: string;
  description: string | null;
  is_default: boolean;
}

const COLOR_OPTIONS = [
  "#8BACFF", "#FBBF24", "#6EE7B7", "#A78BFA", "#F47C7C",
  "#F0C27A", "#F472B6", "#34D399", "#60A5FA", "#818CF8",
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);

  // Form state
  const [formName, setFormName] = useState("");
  const [formColor, setFormColor] = useState("#A78BFA");
  const [formDesc, setFormDesc] = useState("");

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/user/categories");
      const json = await res.json();
      if (json.data) setCategories(json.data);
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  async function handleCreate() {
    if (!formName.trim()) return toast.error("Please enter a category name");
    setCreating(true);

    try {
      const res = await fetch("/api/user/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName,
          color: formColor,
          description: formDesc || null,
        }),
      });

      if (res.ok) {
        toast.success("Category created!");
        setShowForm(false);
        setFormName(""); setFormDesc(""); setFormColor("#A78BFA");
        fetchCategories();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to create category");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    try {
      const res = await fetch(`/api/user/categories?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success(`"${name}" deleted`);
        setCategories(prev => prev.filter(c => c.id !== id));
      }
    } catch {
      toast.error("Failed to delete category");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-[var(--primary)] animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <Link href="/dashboard/settings" className="text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] uppercase tracking-wider transition-colors flex items-center gap-1.5 mb-4 w-fit">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Settings
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-[var(--foreground)] tracking-tight">Categories & Rules</h2>
            <p className="text-sm font-medium text-[var(--muted-foreground)] mt-2">Manage activity categories and configure AI classification rules.</p>
          </div>
          <Button onClick={() => setShowForm(true)} className="bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold rounded-xl hover:opacity-90 transition-all press-effect h-11 px-6 w-fit shadow-[0_0_20px_rgba(139,172,255,0.3)] hover:shadow-[0_0_30px_rgba(139,172,255,0.5)]">
            <Plus className="w-5 h-5 mr-2" /> New Category
          </Button>
        </div>
      </motion.div>

      {/* AI Tip */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="bg-gradient-to-r from-[#8BACFF]/10 via-[#A78BFA]/10 to-transparent border border-[#8BACFF]/20 rounded-2xl p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--surface-0)] border border-[var(--border)] flex items-center justify-center shadow-lg shadow-[#8BACFF]/10 flex-shrink-0">
            <Sparkles className="w-5 h-5 text-[#8BACFF]" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
              Tempo AI Auto-Classification
              <span className="text-[10px] uppercase font-bold text-white bg-gradient-to-r from-[#8BACFF] to-[#A78BFA] px-2 py-0.5 rounded-full shadow-md">Active</span>
            </h4>
            <p className="text-xs font-medium text-[var(--muted-foreground)] mt-1.5 leading-relaxed">
              When you log a new activity, our AI analyzes the description and automatically assigns it to the most relevant category. Add categories to improve classification accuracy.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Empty state */}
      {categories.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <div className="w-20 h-20 mx-auto rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center mb-6">
            <Palette className="w-10 h-10 text-[var(--muted-foreground)]" />
          </div>
          <h3 className="text-xl font-bold text-[var(--foreground)] mb-2">No categories yet</h3>
          <p className="text-sm text-[var(--muted-foreground)] mb-6">Create categories to organize your time entries.</p>
          <Button onClick={() => setShowForm(true)} className="bg-[var(--primary)] text-[var(--primary-foreground)] font-semibold rounded-xl press-effect h-11 px-6">
            <Plus className="w-5 h-5 mr-2" /> Create Your First Category
          </Button>
        </motion.div>
      )}

      {/* Categories List */}
      {categories.length > 0 && (
        <GlassSurface className="p-2 sm:p-4">
          <div className="space-y-2">
            {categories.map((category, index) => (
              <motion.div key={category.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + index * 0.05 }}
                className="group bg-[var(--surface-1)] hover:bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-4 transition-all hover:border-[var(--primary)]/30 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex items-center gap-4">
                  <button className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-grab active:cursor-grabbing hidden sm:block">
                    <GripVertical className="w-5 h-5" />
                  </button>
                  <div className="w-4 h-4 rounded-full shadow-sm" style={{ backgroundColor: category.color }} />
                  <div>
                    <h3 className="text-base font-bold text-[var(--foreground)] min-w-[120px]">{category.name}</h3>
                    {category.description && (
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{category.description}</p>
                    )}
                  </div>
                </div>

                <div className="flex-1 flex flex-wrap gap-2">
                  <span className="text-[11px] font-bold text-[var(--muted-foreground)] uppercase tracking-wider px-2 py-1 bg-[var(--surface-3)] border border-[var(--border)] rounded-md">
                    {category.slug}
                  </span>
                  {category.is_default && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-[#8BACFF]/10 border border-[#8BACFF]/20 rounded-md text-[#8BACFF]">
                      Default
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 sm:ml-auto">
                  <button onClick={() => handleDelete(category.id, category.name)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted-foreground)] bg-[var(--surface-2)] border border-[var(--border)] hover:text-[#F87171] hover:bg-[#F87171]/10 hover:border-[#F87171]/20 transition-all">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </GlassSurface>
      )}

      {/* New Category Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#000000]/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowForm(false)}
          >
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="bg-[var(--surface-0)]/95 backdrop-blur-xl border border-[var(--border)] rounded-2xl p-7 w-full max-w-md shadow-[0_0_50px_rgba(139,172,255,0.1)] relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#8BACFF] to-transparent opacity-50" />

              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-bold text-[var(--foreground)] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#A78BFA]/10 flex items-center justify-center">
                    <Palette className="w-5 h-5 text-[#A78BFA]" />
                  </div>
                  New Category
                </h3>
                <button onClick={() => setShowForm(false)} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors w-8 h-8 rounded-lg hover:bg-[var(--surface-2)] flex items-center justify-center">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Name</label>
                  <input value={formName} onChange={e => setFormName(e.target.value)} placeholder="e.g. Research" className="w-full h-12 px-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)]/50 focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all" />
                </div>

                <div>
                  <label className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Description</label>
                  <input value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Optional short description" className="w-full h-12 px-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-[var(--primary)]/50 focus:ring-1 focus:ring-[var(--primary)]/50 text-sm transition-all" />
                </div>

                <div>
                  <label className="text-xs font-bold text-[var(--foreground)] uppercase tracking-wider mb-2 block pl-1">Color</label>
                  <div className="flex flex-wrap gap-3">
                    {COLOR_OPTIONS.map(c => (
                      <button key={c} onClick={() => setFormColor(c)}
                        className={`w-9 h-9 rounded-xl transition-all ${formColor === c ? "ring-2 ring-offset-2 ring-offset-[var(--surface-0)] scale-110" : "hover:scale-110"}`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <Button onClick={handleCreate} disabled={creating}
                    className="w-full h-12 bg-[var(--primary)] text-[var(--primary-foreground)] font-bold rounded-xl text-base hover:opacity-90 transition-opacity press-effect shadow-[0_0_20px_rgba(139,172,255,0.2)] disabled:opacity-50">
                    {creating ? (
                      <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Creating...</span>
                    ) : "Create Category"}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
