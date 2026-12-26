import { FOOTBALL_CATEGORIES } from '../data/categories';
import {
  AppPreferences,
  AvatarStyleId,
  CategoryInfo,
  LeaderboardEntry,
  MatchConfig,
  MatchResultSummary,
  Question,
  RoomState,
  UserProfile,
} from '../types/game';
import { apiRequest, refreshAccessToken, setAccessToken } from './apiClient';
import { disconnectSocket } from './socketClient';

const PREFS_STORAGE_KEY = 'quizarena_prefs_v1';
const RESULT_CACHE = new Map<string, MatchResultSummary>();

export interface PublicRoomSummary {
  code: string;
  name: string;
  playerCount: number;
  maxPlayers: number;
  questionCount: number;
  isTeamMode?: boolean;
  status?: RoomState['status'];
}

export const prefsApi = {
  get(): AppPreferences {
    const systemReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      const stored = raw ? (JSON.parse(raw) as Partial<AppPreferences>) : {};
      return {
        reducedMotion: stored.reducedMotion ?? systemReduced,
        soundEnabled: stored.soundEnabled ?? true,
        phoneRankAlerts: stored.phoneRankAlerts ?? true,
      };
    } catch {
      return {
        reducedMotion: systemReduced,
        soundEnabled: true,
        phoneRankAlerts: true,
      };
    }
  },
  save(prefs: AppPreferences): void {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  },
};

export const authApi = {
  async bootstrapSession(): Promise<UserProfile> {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      try {
        const res = await apiRequest<{ user: UserProfile }>('/api/users/me');
        return res.user;
      } catch {
        // Fallback to creating a fresh guest session if profile fetch fails
      }
    }
    return this.createGuestSession('Capitaine_Foot');
  },

  async createGuestSession(
    username?: string,
    avatarId: AvatarStyleId = 'striker-emerald',
  ): Promise<UserProfile> {
    const res = await apiRequest<{ user: UserProfile; accessToken: string }>('/api/auth/guest', {
      method: 'POST',
      skipAuthRefresh: true,
      body: JSON.stringify({ username: username?.trim() || undefined, avatarId }),
    });
    setAccessToken(res.accessToken);
    return res.user;
  },

  async register(params: {
    username: string;
    email: string;
    password: string;
    avatarId: AvatarStyleId;
    favoriteClub: string;
    jerseyNumber: number;
    customPhotoUrl?: string;
  }): Promise<UserProfile> {
    const res = await apiRequest<{ user: UserProfile; accessToken: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    setAccessToken(res.accessToken);
    return res.user;
  },

  async login(identifier: string, password: string): Promise<UserProfile> {
    const res = await apiRequest<{ user: UserProfile; accessToken: string }>('/api/auth/login', {
      method: 'POST',
      skipAuthRefresh: true,
      body: JSON.stringify({ identifier, password }),
    });
    setAccessToken(res.accessToken);
    return res.user;
  },

  async forgotPassword(email: string): Promise<{ message: string; devResetToken?: string }> {
    return apiRequest<{ message: string; devResetToken?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      skipAuthRefresh: true,
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      skipAuthRefresh: true,
      body: JSON.stringify({ token, newPassword }),
    });
  },

  async fetchMe(): Promise<UserProfile> {
    const res = await apiRequest<{ user: UserProfile }>('/api/users/me');
    return res.user;
  },

  async updateProfile(updates: {
    username?: string;
    email?: string;
    avatarId?: AvatarStyleId;
    favoriteClub?: string;
    jerseyNumber?: number;
    customPhotoUrl?: string | null;
    friends?: string[];
  }): Promise<UserProfile> {
    const res = await apiRequest<{ user: UserProfile }>('/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.user;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        skipAuthRefresh: true,
      });
    } catch {
      // Clear local session regardless
    } finally {
      setAccessToken(null);
      disconnectSocket();
    }
  },
};

export const roomApi = {
  async getActivePublicRooms(): Promise<PublicRoomSummary[]> {
    try {
      const res = await apiRequest<{ rooms?: PublicRoomSummary[] }>('/api/rooms/public', {
        skipAuthRefresh: true,
      });
      return Array.isArray(res?.rooms) ? res.rooms : [];
    } catch {
      return [];
    }
  },

  async createRoom(config: MatchConfig): Promise<RoomState> {
    const res = await apiRequest<{ room: RoomState }>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(config),
    });
    return res.room;
  },

  async getRoom(code: string): Promise<RoomState> {
    const upper = code.trim().toUpperCase();
    const res = await apiRequest<{ room: RoomState }>(`/api/rooms/${upper}`);
    return res.room;
  },

  async joinRoom(code: string): Promise<RoomState> {
    const upper = code.trim().toUpperCase();
    const res = await apiRequest<{ room: RoomState }>(`/api/rooms/${upper}/join`, {
      method: 'POST',
    });
    return res.room;
  },

  async resetRoomForRematch(code: string): Promise<RoomState> {
    const upper = code.trim().toUpperCase();
    const res = await apiRequest<{ room: RoomState }>(`/api/rooms/${upper}/rematch`, {
      method: 'POST',
    });
    return res.room;
  },

  async updateWhatsAppLink(code: string, whatsappLink: string | null): Promise<RoomState> {
    const upper = code.trim().toUpperCase();
    const res = await apiRequest<{ room: RoomState }>(`/api/rooms/${upper}/whatsapp`, {
      method: 'PATCH',
      body: JSON.stringify({ whatsappLink }),
    });
    return res.room;
  },

  saveLastResult(summary: MatchResultSummary): void {
    RESULT_CACHE.set(summary.roomCode.toUpperCase(), summary);
  },

  getCachedResult(code: string): MatchResultSummary | null {
    return RESULT_CACHE.get(code.trim().toUpperCase()) || null;
  },

  async fetchMatchResult(code: string): Promise<MatchResultSummary> {
    const upper = code.trim().toUpperCase();
    const cached = RESULT_CACHE.get(upper);
    if (cached) return cached;
    const res = await apiRequest<{ summary: MatchResultSummary }>(`/api/rooms/${upper}/results`);
    RESULT_CACHE.set(upper, res.summary);
    return res.summary;
  },
};

export const leaderboardApi = {
  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    const res = await apiRequest<{ entries: LeaderboardEntry[] }>('/api/leaderboard');
    return res.entries;
  },
};

export const categoriesApi = {
  async getCategories(): Promise<CategoryInfo[]> {
    try {
      const res = await apiRequest<{ categories: CategoryInfo[] }>('/api/categories', {
        skipAuthRefresh: true,
      });
      return res.categories;
    } catch {
      return FOOTBALL_CATEGORIES;
    }
  },
  async getOfficialQuestions(): Promise<Question[]> {
    const res = await apiRequest<{ questions: Question[] }>('/api/questions', {
      skipAuthRefresh: true,
    });
    return res.questions;
  },
};

export const customQuestionsApi = {
  async getAll(): Promise<Question[]> {
    const res = await apiRequest<{ questions: Question[] }>('/api/questions/custom');
    return res.questions;
  },

  async saveQuestion(
    input: Omit<Question, 'id' | 'isCustom'> & { id?: string },
  ): Promise<Question> {
    const res = await apiRequest<{ question: Question }>('/api/questions/custom', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.question;
  },

  async deleteQuestion(id: string): Promise<void> {
    await apiRequest(`/api/questions/custom/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
