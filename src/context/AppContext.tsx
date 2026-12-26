import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppPreferences, AvatarStyleId, UserProfile } from '../types/game';
import { authApi, prefsApi } from '../services/arenaApi';

const FALLBACK_GUEST_SHELL: UserProfile = {
  id: 'guest-booting',
  username: 'Capitaine_Foot',
  isGuest: true,
  avatarId: 'striker-emerald',
  jerseyNumber: 10,
  favoriteClub: 'Canon Yaoundé',
  xp: 320,
  level: 1,
  unlockedBadges: [],
  stats: {
    matchesPlayed: 0,
    wins: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    highestScore: 0,
    fastAnswers: 0,
    categoryCorrect: {},
    categoryPlayed: {},
    categoryBestScore: {},
  },
  history: [],
  friends: ['LionsYaounde', 'MaestroZizou', 'Kylian_93', 'DakarStriker'],
  createdAt: new Date().toISOString(),
};

interface AppContextValue {
  user: UserProfile;
  isAuthReady: boolean;
  preferences: AppPreferences;
  setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  updatePreferences: (partial: Partial<AppPreferences>) => void;
  refreshUserProfile: () => Promise<UserProfile | null>;
  loginAsGuest: (username?: string, avatarId?: AvatarStyleId) => Promise<UserProfile>;
  registerUser: (params: {
    username: string;
    email: string;
    password: string;
    avatarId: AvatarStyleId;
    favoriteClub: string;
    jerseyNumber: number;
    customPhotoUrl?: string;
  }) => Promise<UserProfile>;
  loginExisting: (identifier: string, password: string) => Promise<UserProfile>;
  updateUserProfile: (next: UserProfile) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(FALLBACK_GUEST_SHELL);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [preferences, setPreferences] = useState<AppPreferences>(() => prefsApi.get());

  useEffect(() => {
    let active = true;
    authApi
      .bootstrapSession()
      .then((u) => {
        if (active) setUser(u);
      })
      .catch(() => {
        // Offline boot fallback keeps guest shell usable for offline UI
      })
      .finally(() => {
        if (active) setIsAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-reduced-motion',
      preferences.reducedMotion ? 'true' : 'false',
    );
  }, [preferences.reducedMotion]);

  const updatePreferences = useCallback((partial: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...partial };
      prefsApi.save(next);
      return next;
    });
  }, []);

  const refreshUserProfile = useCallback(async () => {
    try {
      const fresh = await authApi.fetchMe();
      setUser(fresh);
      return fresh;
    } catch {
      return null;
    }
  }, []);

  const loginAsGuest = useCallback(
    async (username?: string, avatarId: AvatarStyleId = 'striker-emerald') => {
      const u = await authApi.createGuestSession(username, avatarId);
      setUser(u);
      return u;
    },
    [],
  );

  const registerUser = useCallback(
    async (params: {
      username: string;
      email: string;
      password: string;
      avatarId: AvatarStyleId;
      favoriteClub: string;
      jerseyNumber: number;
      customPhotoUrl?: string;
    }) => {
      const u = await authApi.register(params);
      setUser(u);
      return u;
    },
    [],
  );

  const loginExisting = useCallback(async (identifier: string, password: string) => {
    const u = await authApi.login(identifier, password);
    setUser(u);
    return u;
  }, []);

  const updateUserProfile = useCallback(async (next: UserProfile) => {
    const saved = await authApi.updateProfile({
      username: next.username,
      email: next.email,
      avatarId: next.avatarId,
      favoriteClub: next.favoriteClub,
      jerseyNumber: next.jerseyNumber,
      customPhotoUrl: next.customPhotoUrl ?? null,
      friends: next.friends,
    });
    setUser(saved);
    return saved;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    try {
      const guest = await authApi.createGuestSession('Invité_Foot');
      setUser(guest);
    } catch {
      setUser(FALLBACK_GUEST_SHELL);
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthReady,
        preferences,
        setUser,
        updatePreferences,
        refreshUserProfile,
        loginAsGuest,
        registerUser,
        loginExisting,
        updateUserProfile,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
