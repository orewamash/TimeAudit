import { create } from 'zustand';
import { TimeEntry, Category } from '@/types';

interface TimeState {
  // State
  entries: TimeEntry[];
  categories: Category[];
  currentTimer: TimeEntry | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setEntries: (entries: TimeEntry[]) => void;
  setCategories: (categories: Category[]) => void;
  addEntry: (entry: TimeEntry) => void;
  updateEntry: (id: string, updates: Partial<TimeEntry>) => void;
  deleteEntry: (id: string) => void;
  startTimer: (title: string, categoryId?: string) => void;
  stopTimer: () => TimeEntry | null;
  addCategory: (category: Category) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  getTodayDuration: () => number;
  getWeekDuration: () => number;
}

export const useTimeStore = create<TimeState>((set, get) => ({
  entries: [],
  categories: [],
  currentTimer: null,
  isLoading: false,
  error: null,

  setEntries: (entries) => set({ entries }),
  setCategories: (categories) => set({ categories }),
  addEntry: (entry) => set((state) => ({ entries: [entry, ...state.entries] })),
  updateEntry: (id, updates) => set((state) => ({
    entries: state.entries.map((e) => e.id === id ? { ...e, ...updates } : e)
  })),
  deleteEntry: (id) => set((state) => ({
    entries: state.entries.filter((e) => e.id !== id)
  })),
  startTimer: (title, categoryId) => {
    const newEntry: Partial<TimeEntry> = {
      title,
      category_id: categoryId,
      start_time: new Date().toISOString(),
      is_running: true,
      source: 'manual',
    };
    set({ currentTimer: newEntry as TimeEntry });
  },
  stopTimer: () => {
    const { currentTimer } = get();
    if (currentTimer) {
      const endTime = new Date().toISOString();
      const duration = Math.floor(
        (new Date(endTime).getTime() - new Date(currentTimer.start_time).getTime()) / 1000
      );
      const completedEntry = { ...currentTimer, end_time: endTime, duration, is_running: false };
      set((state) => ({
        entries: [completedEntry as TimeEntry, ...state.entries],
        currentTimer: null,
      }));
      return completedEntry as TimeEntry;
    }
    return null;
  },
  addCategory: (category) => set((state) => ({
    categories: [...state.categories, category]
  })),
  updateCategory: (id, updates) => set((state) => ({
    categories: state.categories.map((c) => c.id === id ? { ...c, ...updates } : c)
  })),
  deleteCategory: (id) => set((state) => ({
    categories: state.categories.filter((c) => c.id !== id)
  })),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  getTodayDuration: () => {
    const { entries } = get();
    const today = new Date().toDateString();
    return entries
      .filter(e => new Date(e.start_time).toDateString() === today && e.duration)
      .reduce((sum, e) => sum + (e.duration || 0), 0);
  },
  getWeekDuration: () => {
    const { entries } = get();
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return entries
      .filter(e => new Date(e.start_time) >= weekAgo && e.duration)
      .reduce((sum, e) => sum + (e.duration || 0), 0);
  },
}));
