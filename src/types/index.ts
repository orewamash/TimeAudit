// User types
export interface Profile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  timezone: string;
  onboarded: boolean;
  plan: 'free' | 'pro';
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
}

// Category types
export interface Category {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  is_default: boolean;
  created_at: string;
}

// Time entry types
export interface TimeEntry {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  start_time: string;
  end_time?: string;
  duration?: number;
  category_id?: string;
  category?: Category;
  tags?: string[];
  is_running: boolean;
  source: 'manual' | 'ai' | 'import';
  created_at: string;
  updated_at: string;
}

// AI types
export interface AIClassification {
  id: string;
  user_id: string;
  raw_input: string;
  classified_title?: string;
  description?: string;
  category_id?: string;
  confidence?: number;
  processed: boolean;
  created_at: string;
}

export interface AIExtractResult {
  title: string;
  description?: string;
  start_time?: string;
  end_time?: string;
  duration?: number;
  category?: string;
  category_id?: string;
  confidence: number;
}

// API response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  code?: string;
}

// Dashboard stats
export interface DashboardStats {
  totalDuration: number;
  entriesCount: number;
  activeTimer: TimeEntry | null;
  topCategories: { category: Category; duration: number }[];
  dailyStats: { date: string; duration: number }[];
}

// Pricing plans
export interface PricingPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  interval: 'month' | 'year';
  features: string[];
  highlighted?: boolean;
}
