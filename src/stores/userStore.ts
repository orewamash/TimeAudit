import { create } from 'zustand';
import { Profile } from '@/types';

interface UserState {
  profile: Profile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setProfile: (profile: Profile | null) => void;
  setLoading: (loading: boolean) => void;
  setAuthenticated: (auth: boolean) => void;
  updateProfile: (updates: Partial<Profile>) => void;
  isPro: () => boolean;
}

export const useUserStore = create<UserState>((set, get) => ({
  profile: null,
  isLoading: true,
  isAuthenticated: false,
  setProfile: (profile) => set({ profile, isLoading: false }),
  setLoading: (loading) => set({ isLoading: loading }),
  setAuthenticated: (auth) => set({ isAuthenticated: auth }),
  updateProfile: (updates) => set((state) => ({
    profile: state.profile ? { ...state.profile, ...updates } : null,
  })),
  isPro: () => get().profile?.plan === 'pro',
}));
