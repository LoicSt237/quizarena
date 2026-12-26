import fs from 'fs';
import path from 'path';
import type { Prisma } from '@prisma/client';
import { BADGE_DEFINITIONS, FOOTBALL_CATEGORIES } from '../../data/categories';
import { FOOTBALL_QUESTIONS } from '../../data/questions';
import {
  AvatarStyleId,
  BadgeDefinition,
  CategoryId,
  CategoryInfo,
  Difficulty,
  LeaderboardEntry,
  LobbyPlayer,
  MatchConfig,
  MatchHistoryItem,
  MatchResultSummary,
  Question,
  QuestionReview,
  RoomChatMessage,
  RoomState,
  UserProfile,
  UserStats,
} from '../../types/game';
import { calculateLevelFromXp, evaluateNewlyUnlockedBadges } from '../../services/gameEngine';
import { getPrismaClient, initializePrisma } from './client';

export interface StoredUserRecord extends UserProfile {
  passwordHash: string | null;
}

export interface StoredRefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface StoredPasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export interface StoredRoomRecord extends RoomState {
  id: string;
  lastActivityAt: string;
}

export interface StoredCompletedGame {
  id: string;
  roomCode: string;
  mode: 'solo' | 'multiplayer';
  config: MatchConfig;
  standings: LobbyPlayer[];
  questionReviewsByUser: Record<string, QuestionReview[]>;
  xpEarnedByUser: Record<string, number>;
  newBadgesByUser: Record<string, BadgeDefinition[]>;
  completedAt: string;
}

interface LocalStoreSchema {
  users: StoredUserRecord[];
  refreshTokens: StoredRefreshToken[];
  passwordResets: StoredPasswordResetToken[];
  categories: CategoryInfo[];
  questions: Question[];
  rooms: Record<string, StoredRoomRecord>;
  completedGames: Record<string, StoredCompletedGame>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'quizarena-store.json');

const SEED_RIVALS: StoredUserRecord[] = [
  {
    id: 'rival-1',
    username: 'LionsYaounde',
    email: 'lions@quizarena.local',
    passwordHash: null,
    isGuest: false,
    avatarId: 'lion-crimson',
    jerseyNumber: 9,
    favoriteClub: 'Canon Yaoundé',
    xp: 12450,
    level: 15,
    unlockedBadges: ['roi-du-but', 'fierte-lions', 'champion-arene'],
    stats: {
      matchesPlayed: 48,
      wins: 38,
      totalAnswered: 480,
      totalCorrect: 422,
      bestStreak: 11,
      highestScore: 14800,
      fastAnswers: 94,
      categoryCorrect: { 'football-camerounais': 80, 'can-selections': 64 },
      categoryPlayed: { 'football-camerounais': 90, 'can-selections': 75 },
      categoryBestScore: { 'football-camerounais': 14800 },
    },
    history: [],
    friends: ['MaestroZizou', 'Kylian_93', 'DakarStriker'],
    createdAt: '2026-01-01T10:00:00.000Z',
  },
  {
    id: 'rival-2',
    username: 'MaestroZizou',
    email: 'zizou@quizarena.local',
    passwordHash: null,
    isGuest: false,
    avatarId: 'maestro-cyan',
    jerseyNumber: 5,
    favoriteClub: 'Real Madrid',
    xp: 16200,
    level: 18,
    unlockedBadges: ['roi-du-but', 'legende-football', 'maitre-ucl', 'champion-arene'],
    stats: {
      matchesPlayed: 60,
      wins: 51,
      totalAnswered: 600,
      totalCorrect: 546,
      bestStreak: 14,
      highestScore: 16200,
      fastAnswers: 120,
      categoryCorrect: { 'ligue-des-champions': 95, clubs: 88 },
      categoryPlayed: { 'ligue-des-champions': 102, clubs: 95 },
      categoryBestScore: { 'ligue-des-champions': 16200 },
    },
    history: [],
    friends: ['LionsYaounde', 'Kylian_93'],
    createdAt: '2026-01-02T10:00:00.000Z',
  },
  {
    id: 'rival-3',
    username: 'Kylian_93',
    email: 'kylian@quizarena.local',
    passwordHash: null,
    isGuest: false,
    avatarId: 'striker-emerald',
    jerseyNumber: 10,
    favoriteClub: 'Paris Saint-Germain',
    xp: 8900,
    level: 12,
    unlockedBadges: ['roi-du-but', 'sprinteur-arena'],
    stats: {
      matchesPlayed: 38,
      wins: 27,
      totalAnswered: 380,
      totalCorrect: 319,
      bestStreak: 9,
      highestScore: 13100,
      fastAnswers: 78,
      categoryCorrect: { joueurs: 72 },
      categoryPlayed: { joueurs: 84 },
      categoryBestScore: { joueurs: 13100 },
    },
    history: [],
    friends: ['LionsYaounde', 'MaestroZizou'],
    createdAt: '2026-01-03T10:00:00.000Z',
  },
  {
    id: 'rival-4',
    username: 'DakarStriker',
    email: 'dakar@quizarena.local',
    passwordHash: null,
    isGuest: false,
    avatarId: 'captain-gold',
    jerseyNumber: 19,
    favoriteClub: 'Liverpool',
    xp: 9840,
    level: 13,
    unlockedBadges: ['expert-can', 'roi-du-but'],
    stats: {
      matchesPlayed: 41,
      wins: 31,
      totalAnswered: 410,
      totalCorrect: 353,
      bestStreak: 10,
      highestScore: 13900,
      fastAnswers: 82,
      categoryCorrect: { 'can-selections': 60 },
      categoryPlayed: { 'can-selections': 70 },
      categoryBestScore: { 'can-selections': 13900 },
    },
    history: [],
    friends: ['LionsYaounde'],
    createdAt: '2026-01-04T10:00:00.000Z',
  },
  {
    id: 'rival-5',
    username: 'TikiTakaPro',
    email: 'tikitaka@quizarena.local',
    passwordHash: null,
    isGuest: false,
    avatarId: 'playmaker-blue',
    jerseyNumber: 8,
    favoriteClub: 'FC Barcelone',
    xp: 5600,
    level: 9,
    unlockedBadges: ['roi-du-but'],
    stats: {
      matchesPlayed: 28,
      wins: 16,
      totalAnswered: 280,
      totalCorrect: 221,
      bestStreak: 7,
      highestScore: 11200,
      fastAnswers: 45,
      categoryCorrect: {},
      categoryPlayed: {},
      categoryBestScore: {},
    },
    history: [],
    friends: [],
    createdAt: '2026-01-05T10:00:00.000Z',
  },
  {
    id: 'rival-6',
    username: 'CairoPharaoh',
    email: 'cairo@quizarena.local',
    passwordHash: null,
    isGuest: false,
    avatarId: 'striker-emerald',
    jerseyNumber: 11,
    favoriteClub: 'Al Ahly',
    xp: 11100,
    level: 14,
    unlockedBadges: ['expert-can', 'legende-football'],
    stats: {
      matchesPlayed: 44,
      wins: 33,
      totalAnswered: 440,
      totalCorrect: 383,
      bestStreak: 12,
      highestScore: 14300,
      fastAnswers: 89,
      categoryCorrect: { 'football-africain': 74 },
      categoryPlayed: { 'football-africain': 82 },
      categoryBestScore: { 'football-africain': 14300 },
    },
    history: [],
    friends: [],
    createdAt: '2026-01-06T10:00:00.000Z',
  },
  {
    id: 'rival-7',
    username: 'WallKeeper',
    email: 'keeper@quizarena.local',
    passwordHash: null,
    isGuest: false,
    avatarId: 'keeper-violet',
    jerseyNumber: 1,
    favoriteClub: 'AC Milan',
    xp: 3900,
    level: 7,
    unlockedBadges: [],
    stats: {
      matchesPlayed: 21,
      wins: 11,
      totalAnswered: 210,
      totalCorrect: 158,
      bestStreak: 6,
      highestScore: 9900,
      fastAnswers: 32,
      categoryCorrect: {},
      categoryPlayed: {},
      categoryBestScore: {},
    },
    history: [],
    friends: [],
    createdAt: '2026-01-07T10:00:00.000Z',
  },
];

let storeCache: LocalStoreSchema | null = null;

function createInitialLocalStore(): LocalStoreSchema {
  return {
    users: SEED_RIVALS.map((u) => ({ ...u })),
    refreshTokens: [],
    passwordResets: [],
    categories: FOOTBALL_CATEGORIES.map((c) => ({ ...c })),
    questions: FOOTBALL_QUESTIONS.map((q) => ({ ...q })),
    rooms: {},
    completedGames: {},
  };
}

function loadLocalStore(): LocalStoreSchema {
  if (storeCache) return storeCache;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalStoreSchema>;
      storeCache = {
        users: parsed.users && parsed.users.length > 0 ? parsed.users : createInitialLocalStore().users,
        refreshTokens: parsed.refreshTokens || [],
        passwordResets: parsed.passwordResets || [],
        categories: parsed.categories && parsed.categories.length > 0 ? parsed.categories : FOOTBALL_CATEGORIES,
        questions: parsed.questions && parsed.questions.length > 0 ? parsed.questions : FOOTBALL_QUESTIONS,
        rooms: parsed.rooms || {},
        completedGames: parsed.completedGames || {},
      };
      return storeCache;
    } catch {
      // Corrupt store file: recreate clean seeded store
    }
  }
  storeCache = createInitialLocalStore();
  persistLocalStore();
  return storeCache;
}

function persistLocalStore(): void {
  if (!storeCache) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(storeCache, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function toJsonRecord(obj: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(obj ?? {})) as Prisma.InputJsonValue;
}

function parseJsonRecord<T>(val: unknown, fallback: T): T {
  if (!val || typeof val !== 'object') return fallback;
  return val as T;
}

function mapPrismaUserToProfile(
  row: {
    id: string;
    username: string;
    email: string | null;
    passwordHash: string | null;
    isGuest: boolean;
    avatarId: string;
    customPhotoUrl: string | null;
    jerseyNumber: number;
    favoriteClub: string;
    xp: number;
    level: number;
    matchesPlayed: number;
    wins: number;
    totalAnswered: number;
    totalCorrect: number;
    bestStreak: number;
    highestScore: number;
    fastAnswers: number;
    categoryCorrectJson: unknown;
    categoryPlayedJson: unknown;
    categoryBestJson: unknown;
    friendsJson: unknown;
    createdAt: Date;
    achievements?: Array<{ achievementId: string }>;
    gameHistories?: Array<{
      id: string;
      roomCode: string;
      mode: 'solo' | 'multiplayer';
      categoriesJson: unknown;
      difficulty: string;
      score: number;
      correctCount: number;
      totalQuestions: number;
      rank: number;
      playerCount: number;
      xpEarned: number;
      playedAt: Date;
    }>;
  },
): StoredUserRecord {
  const stats: UserStats = {
    matchesPlayed: row.matchesPlayed,
    wins: row.wins,
    totalAnswered: row.totalAnswered,
    totalCorrect: row.totalCorrect,
    bestStreak: row.bestStreak,
    highestScore: row.highestScore,
    fastAnswers: row.fastAnswers,
    categoryCorrect: parseJsonRecord(row.categoryCorrectJson, {}),
    categoryPlayed: parseJsonRecord(row.categoryPlayedJson, {}),
    categoryBestScore: parseJsonRecord(row.categoryBestJson, {}),
  };

  const history: MatchHistoryItem[] = (row.gameHistories || []).map((h) => ({
    id: h.id,
    roomCode: h.roomCode,
    mode: h.mode,
    categories: parseJsonRecord<CategoryId[]>(h.categoriesJson, []),
    difficulty: h.difficulty as Difficulty | 'mix',
    score: h.score,
    correctCount: h.correctCount,
    totalQuestions: h.totalQuestions,
    rank: h.rank,
    playerCount: h.playerCount,
    xpEarned: h.xpEarned,
    playedAt: h.playedAt.toISOString(),
  }));

  return {
    id: row.id,
    username: row.username,
    email: row.email ?? undefined,
    passwordHash: row.passwordHash,
    customPhotoUrl: row.customPhotoUrl ?? undefined,
    isGuest: row.isGuest,
    avatarId: row.avatarId as AvatarStyleId,
    jerseyNumber: row.jerseyNumber,
    favoriteClub: row.favoriteClub,
    xp: row.xp,
    level: row.level,
    unlockedBadges: (row.achievements || []).map((a) => a.achievementId),
    stats,
    history,
    friends: parseJsonRecord<string[]>(row.friendsJson, ['LionsYaounde', 'MaestroZizou', 'Kylian_93', 'DakarStriker']),
    createdAt: row.createdAt.toISOString(),
  };
}

export function sanitizeUserProfile(record: StoredUserRecord): UserProfile {
  const { passwordHash: _passwordHash, ...profile } = record;
  return profile;
}

export async function initRepository(): Promise<{ mode: 'mysql' | 'local-store' }> {
  const { client, isMySqlConnected } = await initializePrisma();
  if (isMySqlConnected && client) {
    // Ensure base categories, badges, and questions exist when MySQL starts empty
    const catCount = await client.category.count();
    if (catCount === 0) {
      for (let i = 0; i < FOOTBALL_CATEGORIES.length; i += 1) {
        const cat = FOOTBALL_CATEGORIES[i];
        await client.category.upsert({
          where: { id: cat.id },
          update: {},
          create: {
            id: cat.id,
            name: cat.name,
            shortName: cat.shortName,
            description: cat.description,
            accentColor: cat.accentColor,
            iconKey: cat.iconKey,
            featuredStat: cat.featuredStat,
            sortOrder: i,
          },
        });
      }
      for (const badge of BADGE_DEFINITIONS) {
        await client.achievement.upsert({
          where: { id: badge.id },
          update: {},
          create: {
            id: badge.id,
            name: badge.name,
            description: badge.description,
            requirementLabel: badge.requirementLabel,
            accentColor: badge.accentColor,
            categoryRef: badge.categoryRef ?? null,
            targetValue: badge.targetValue,
            metricKey: badge.metricKey,
          },
        });
      }
      for (const q of FOOTBALL_QUESTIONS) {
        await client.question.upsert({
          where: { id: q.id },
          update: {},
          create: {
            id: q.id,
            categoryId: q.category,
            difficulty: q.difficulty,
            prompt: q.prompt,
            optionsJson: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            isCustom: false,
          },
        });
      }
    }
    return { mode: 'mysql' };
  }

  loadLocalStore();
  return { mode: 'local-store' };
}

export const repository = {
  // ---------------- USERS ----------------
  async getUserById(userId: string): Promise<StoredUserRecord | null> {
    const prisma = getPrismaClient();
    if (prisma) {
      const row = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          achievements: { select: { achievementId: true } },
          gameHistories: { orderBy: { playedAt: 'desc' }, take: 25 },
        },
      });
      return row ? mapPrismaUserToProfile(row) : null;
    }
    const store = loadLocalStore();
    return store.users.find((u) => u.id === userId) || null;
  },

  async getUserByIdentifier(identifier: string): Promise<StoredUserRecord | null> {
    const clean = identifier.trim().toLowerCase();
    const prisma = getPrismaClient();
    if (prisma) {
      const row = await prisma.user.findFirst({
        where: {
          OR: [{ email: clean }, { username: identifier.trim() }],
        },
        include: {
          achievements: { select: { achievementId: true } },
          gameHistories: { orderBy: { playedAt: 'desc' }, take: 25 },
        },
      });
      return row ? mapPrismaUserToProfile(row) : null;
    }
    const store = loadLocalStore();
    return (
      store.users.find(
        (u) => u.email?.toLowerCase() === clean || u.username.toLowerCase() === clean,
      ) || null
    );
  },

  async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const clean = email.trim().toLowerCase();
    const prisma = getPrismaClient();
    if (prisma) {
      const row = await prisma.user.findUnique({
        where: { email: clean },
        include: {
          achievements: { select: { achievementId: true } },
          gameHistories: { orderBy: { playedAt: 'desc' }, take: 25 },
        },
      });
      return row ? mapPrismaUserToProfile(row) : null;
    }
    const store = loadLocalStore();
    return store.users.find((u) => u.email?.toLowerCase() === clean) || null;
  },

  async getUserByUsername(username: string): Promise<StoredUserRecord | null> {
    const clean = username.trim().toLowerCase();
    const prisma = getPrismaClient();
    if (prisma) {
      const row = await prisma.user.findUnique({
        where: { username: username.trim() },
        include: {
          achievements: { select: { achievementId: true } },
          gameHistories: { orderBy: { playedAt: 'desc' }, take: 25 },
        },
      });
      return row ? mapPrismaUserToProfile(row) : null;
    }
    const store = loadLocalStore();
    return store.users.find((u) => u.username.toLowerCase() === clean) || null;
  },

  async createUser(input: {
    id?: string;
    username: string;
    email?: string;
    passwordHash: string | null;
    isGuest: boolean;
    avatarId: AvatarStyleId;
    jerseyNumber: number;
    favoriteClub: string;
    customPhotoUrl?: string;
    xp?: number;
  }): Promise<StoredUserRecord> {
    const xp = input.xp ?? (input.isGuest ? 320 : 600);
    const level = calculateLevelFromXp(xp).level;
    const prisma = getPrismaClient();
    if (prisma) {
      const created = await prisma.user.create({
        data: {
          ...(input.id ? { id: input.id } : {}),
          username: input.username,
          email: input.email ? input.email.toLowerCase() : null,
          passwordHash: input.passwordHash,
          isGuest: input.isGuest,
          avatarId: input.avatarId,
          jerseyNumber: input.jerseyNumber,
          favoriteClub: input.favoriteClub,
          customPhotoUrl: input.customPhotoUrl ?? null,
          xp,
          level,
          categoryCorrectJson: {},
          categoryPlayedJson: {},
          categoryBestJson: {},
          friendsJson: ['LionsYaounde', 'MaestroZizou', 'Kylian_93', 'DakarStriker'],
        },
        include: {
          achievements: { select: { achievementId: true } },
          gameHistories: { orderBy: { playedAt: 'desc' }, take: 25 },
        },
      });
      return mapPrismaUserToProfile(created);
    }

    const store = loadLocalStore();
    const record: StoredUserRecord = {
      id: input.id || `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      username: input.username,
      email: input.email ? input.email.toLowerCase() : undefined,
      passwordHash: input.passwordHash,
      isGuest: input.isGuest,
      avatarId: input.avatarId,
      jerseyNumber: input.jerseyNumber,
      favoriteClub: input.favoriteClub,
      customPhotoUrl: input.customPhotoUrl,
      xp,
      level,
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
    store.users.push(record);
    persistLocalStore();
    return record;
  },

  async updateUser(
    userId: string,
    updates: Partial<{
      username: string;
      email: string | null;
      passwordHash: string | null;
      isGuest: boolean;
      avatarId: AvatarStyleId;
      customPhotoUrl: string | null;
      jerseyNumber: number;
      favoriteClub: string;
      xp: number;
      level: number;
      friends: string[];
    }>,
  ): Promise<StoredUserRecord | null> {
    const prisma = getPrismaClient();
    if (prisma) {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(updates.username !== undefined ? { username: updates.username } : {}),
          ...(updates.email !== undefined ? { email: updates.email } : {}),
          ...(updates.passwordHash !== undefined ? { passwordHash: updates.passwordHash } : {}),
          ...(updates.isGuest !== undefined ? { isGuest: updates.isGuest } : {}),
          ...(updates.avatarId !== undefined ? { avatarId: updates.avatarId } : {}),
          ...(updates.customPhotoUrl !== undefined ? { customPhotoUrl: updates.customPhotoUrl } : {}),
          ...(updates.jerseyNumber !== undefined ? { jerseyNumber: updates.jerseyNumber } : {}),
          ...(updates.favoriteClub !== undefined ? { favoriteClub: updates.favoriteClub } : {}),
          ...(updates.xp !== undefined ? { xp: updates.xp } : {}),
          ...(updates.level !== undefined ? { level: updates.level } : {}),
          ...(updates.friends !== undefined ? { friendsJson: updates.friends } : {}),
        },
        include: {
          achievements: { select: { achievementId: true } },
          gameHistories: { orderBy: { playedAt: 'desc' }, take: 25 },
        },
      });
      return mapPrismaUserToProfile(updated);
    }

    const store = loadLocalStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx < 0) return null;
    const current = store.users[idx];
    const next: StoredUserRecord = {
      ...current,
      ...(updates.username !== undefined ? { username: updates.username } : {}),
      ...(updates.email !== undefined ? { email: updates.email ?? undefined } : {}),
      ...(updates.passwordHash !== undefined ? { passwordHash: updates.passwordHash } : {}),
      ...(updates.isGuest !== undefined ? { isGuest: updates.isGuest } : {}),
      ...(updates.avatarId !== undefined ? { avatarId: updates.avatarId } : {}),
      ...(updates.customPhotoUrl !== undefined
        ? { customPhotoUrl: updates.customPhotoUrl ?? undefined }
        : {}),
      ...(updates.jerseyNumber !== undefined ? { jerseyNumber: updates.jerseyNumber } : {}),
      ...(updates.favoriteClub !== undefined ? { favoriteClub: updates.favoriteClub } : {}),
      ...(updates.xp !== undefined ? { xp: updates.xp } : {}),
      ...(updates.level !== undefined ? { level: updates.level } : {}),
      ...(updates.friends !== undefined ? { friends: updates.friends } : {}),
    };
    store.users[idx] = next;
    persistLocalStore();
    return next;
  },

  async listLeaderboard(currentUserId?: string): Promise<LeaderboardEntry[]> {
    const prisma = getPrismaClient();
    let users: StoredUserRecord[] = [];
    if (prisma) {
      const rows = await prisma.user.findMany({
        where: {
          OR: [{ isGuest: false }, ...(currentUserId ? [{ id: currentUserId }] : [])],
        },
        orderBy: { xp: 'desc' },
        take: 50,
      });
      users = rows.map((r) => mapPrismaUserToProfile(r));
    } else {
      const store = loadLocalStore();
      users = store.users
        .filter((u) => !u.isGuest || u.id === currentUserId)
        .sort((a, b) => b.xp - a.xp)
        .slice(0, 50);
    }

    const current = currentUserId ? users.find((u) => u.id === currentUserId) : undefined;
    const friendSet = new Set(current?.friends || []);

    return users.map((u) => {
      const accuracy =
        u.stats.totalAnswered > 0
          ? Math.round((u.stats.totalCorrect / u.stats.totalAnswered) * 100)
          : 0;
      return {
        id: u.id,
        username: u.username,
        avatarId: u.avatarId,
        photoUrl: u.customPhotoUrl,
        jerseyNumber: u.jerseyNumber,
        favoriteClub: u.favoriteClub,
        level: u.level,
        xp: u.xp,
        wins: u.stats.wins,
        accuracy,
        bestStreak: u.stats.bestStreak,
        isFriend: u.id === currentUserId || friendSet.has(u.username),
        isCurrentUser: u.id === currentUserId,
      };
    });
  },

  // ---------------- TOKENS ----------------
  async saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.refreshToken.create({
        data: { userId, tokenHash, expiresAt },
      });
      return;
    }
    const store = loadLocalStore();
    store.refreshTokens = store.refreshTokens.filter((t) => new Date(t.expiresAt) > new Date());
    store.refreshTokens.push({
      id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      tokenHash,
      expiresAt: expiresAt.toISOString(),
      revokedAt: null,
      createdAt: new Date().toISOString(),
    });
    persistLocalStore();
  },

  async findValidRefreshToken(tokenHash: string): Promise<{ userId: string } | null> {
    const now = new Date();
    const prisma = getPrismaClient();
    if (prisma) {
      const row = await prisma.refreshToken.findUnique({ where: { tokenHash } });
      if (!row || row.revokedAt || row.expiresAt <= now) return null;
      return { userId: row.userId };
    }
    const store = loadLocalStore();
    const row = store.refreshTokens.find(
      (t) => t.tokenHash === tokenHash && !t.revokedAt && new Date(t.expiresAt) > now,
    );
    return row ? { userId: row.userId } : null;
  },

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return;
    }
    const store = loadLocalStore();
    store.refreshTokens = store.refreshTokens.map((t) =>
      t.tokenHash === tokenHash && !t.revokedAt ? { ...t, revokedAt: new Date().toISOString() } : t,
    );
    persistLocalStore();
  },

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return;
    }
    const store = loadLocalStore();
    store.refreshTokens = store.refreshTokens.map((t) =>
      t.userId === userId && !t.revokedAt ? { ...t, revokedAt: new Date().toISOString() } : t,
    );
    persistLocalStore();
  },

  async createPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.passwordResetToken.create({
        data: { userId, tokenHash, expiresAt },
      });
      return;
    }
    const store = loadLocalStore();
    store.passwordResets.push({
      id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      tokenHash,
      expiresAt: expiresAt.toISOString(),
      usedAt: null,
      createdAt: new Date().toISOString(),
    });
    persistLocalStore();
  },

  async consumePasswordResetToken(tokenHash: string): Promise<{ userId: string } | null> {
    const now = new Date();
    const prisma = getPrismaClient();
    if (prisma) {
      const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
      if (!row || row.usedAt || row.expiresAt <= now) return null;
      await prisma.passwordResetToken.update({
        where: { id: row.id },
        data: { usedAt: now },
      });
      return { userId: row.userId };
    }
    const store = loadLocalStore();
    const row = store.passwordResets.find(
      (t) => t.tokenHash === tokenHash && !t.usedAt && new Date(t.expiresAt) > now,
    );
    if (!row) return null;
    row.usedAt = now.toISOString();
    persistLocalStore();
    return { userId: row.userId };
  },

  // ---------------- CATEGORIES & QUESTIONS ----------------
  async listCategories(): Promise<CategoryInfo[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
      return rows.map((r) => ({
        id: r.id as CategoryId,
        name: r.name,
        shortName: r.shortName,
        description: r.description,
        accentColor: r.accentColor,
        iconKey: r.iconKey,
        featuredStat: r.featuredStat,
      }));
    }
    return loadLocalStore().categories;
  },

  async listQuestions(filters?: {
    isCustom?: boolean;
    authorId?: string;
    category?: CategoryId;
    difficulty?: Difficulty;
  }): Promise<Question[]> {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.question.findMany({
        where: {
          ...(filters?.isCustom !== undefined ? { isCustom: filters.isCustom } : {}),
          ...(filters?.authorId ? { authorId: filters.authorId } : {}),
          ...(filters?.category ? { categoryId: filters.category } : {}),
          ...(filters?.difficulty ? { difficulty: filters.difficulty } : {}),
        },
        orderBy: { createdAt: 'desc' },
      });
      return rows.map((r) => ({
        id: r.id,
        category: r.categoryId as CategoryId,
        difficulty: r.difficulty as Difficulty,
        prompt: r.prompt,
        options: r.optionsJson as [string, string, string, string],
        correctIndex: r.correctIndex as 0 | 1 | 2 | 3,
        explanation: r.explanation,
        isCustom: r.isCustom,
        authorName: r.authorName ?? undefined,
      }));
    }

    const store = loadLocalStore();
    return store.questions.filter((q) => {
      if (filters?.isCustom !== undefined && Boolean(q.isCustom) !== filters.isCustom) return false;
      if (filters?.category && q.category !== filters.category) return false;
      if (filters?.difficulty && q.difficulty !== filters.difficulty) return false;
      return true;
    });
  },

  async createOrUpdateCustomQuestion(
    authorId: string,
    authorName: string,
    input: {
      id?: string;
      category: CategoryId;
      difficulty: Difficulty;
      prompt: string;
      options: [string, string, string, string];
      correctIndex: 0 | 1 | 2 | 3;
      explanation: string;
    },
  ): Promise<Question> {
    const qId = input.id || `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const prisma = getPrismaClient();
    if (prisma) {
      const existing = input.id ? await prisma.question.findUnique({ where: { id: input.id } }) : null;
      if (existing && existing.isCustom && existing.authorId && existing.authorId !== authorId) {
        throw new Error('FORBIDDEN_QUESTION');
      }
      const saved = await prisma.question.upsert({
        where: { id: qId },
        update: {
          categoryId: input.category,
          difficulty: input.difficulty,
          prompt: input.prompt,
          optionsJson: input.options,
          correctIndex: input.correctIndex,
          explanation: input.explanation,
          authorName,
        },
        create: {
          id: qId,
          categoryId: input.category,
          difficulty: input.difficulty,
          prompt: input.prompt,
          optionsJson: input.options,
          correctIndex: input.correctIndex,
          explanation: input.explanation,
          isCustom: true,
          authorId,
          authorName,
        },
      });
      return {
        id: saved.id,
        category: saved.categoryId as CategoryId,
        difficulty: saved.difficulty as Difficulty,
        prompt: saved.prompt,
        options: saved.optionsJson as [string, string, string, string],
        correctIndex: saved.correctIndex as 0 | 1 | 2 | 3,
        explanation: saved.explanation,
        isCustom: true,
        authorName: saved.authorName ?? authorName,
      };
    }

    const store = loadLocalStore();
    const q: Question = {
      id: qId,
      category: input.category,
      difficulty: input.difficulty,
      prompt: input.prompt,
      options: input.options,
      correctIndex: input.correctIndex,
      explanation: input.explanation,
      isCustom: true,
      authorName,
    };
    const idx = store.questions.findIndex((item) => item.id === qId);
    if (idx >= 0) store.questions[idx] = q;
    else store.questions.unshift(q);
    persistLocalStore();
    return q;
  },

  async deleteCustomQuestion(questionId: string, requesterId: string): Promise<boolean> {
    const prisma = getPrismaClient();
    if (prisma) {
      const existing = await prisma.question.findUnique({ where: { id: questionId } });
      if (!existing || !existing.isCustom) return false;
      if (existing.authorId && existing.authorId !== requesterId) {
        throw new Error('FORBIDDEN_QUESTION');
      }
      await prisma.question.delete({ where: { id: questionId } });
      return true;
    }

    const store = loadLocalStore();
    const before = store.questions.length;
    store.questions = store.questions.filter((q) => !(q.id === questionId && q.isCustom));
    if (store.questions.length !== before) {
      persistLocalStore();
      return true;
    }
    return false;
  },

  // ---------------- ROOMS ----------------
  async saveRoom(room: StoredRoomRecord): Promise<void> {
    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.$transaction(async (tx) => {
        const upsertedRoom = await tx.room.upsert({
          where: { code: room.code },
          update: {
            roomName: room.config.roomName,
            hostId: room.hostId,
            mode: room.config.mode,
            status: room.status,
            isTeamMode: Boolean(room.config.isTeamMode),
            teamCount: room.config.teamCount || 2,
            teamsJson: room.config.teams ? toJsonRecord(room.config.teams) : undefined,
            questionSource: room.config.questionSource || 'official',
            moderatorSpectator: Boolean(room.config.moderatorSpectator),
            categoriesJson: toJsonRecord(room.config.categories),
            difficulty: room.config.difficulty,
            questionCount: room.config.questionCount,
            timePerQuestion: room.config.timePerQuestion,
            maxPlayers: room.config.maxPlayers,
            questionIdsJson: toJsonRecord(room.questionIds),
            customQuestionsJson: room.customQuestions ? toJsonRecord(room.customQuestions) : undefined,
            currentQuestionIndex: room.currentQuestionIndex,
            messagesJson: toJsonRecord(room.messages),
            whatsappLink: room.whatsappLink ?? null,
            lastActivityAt: new Date(room.lastActivityAt),
          },
          create: {
            id: room.id,
            code: room.code,
            roomName: room.config.roomName,
            hostId: room.hostId,
            mode: room.config.mode,
            status: room.status,
            isTeamMode: Boolean(room.config.isTeamMode),
            teamCount: room.config.teamCount || 2,
            teamsJson: room.config.teams ? toJsonRecord(room.config.teams) : undefined,
            questionSource: room.config.questionSource || 'official',
            moderatorSpectator: Boolean(room.config.moderatorSpectator),
            categoriesJson: toJsonRecord(room.config.categories),
            difficulty: room.config.difficulty,
            questionCount: room.config.questionCount,
            timePerQuestion: room.config.timePerQuestion,
            maxPlayers: room.config.maxPlayers,
            questionIdsJson: toJsonRecord(room.questionIds),
            customQuestionsJson: room.customQuestions ? toJsonRecord(room.customQuestions) : undefined,
            currentQuestionIndex: room.currentQuestionIndex,
            messagesJson: toJsonRecord(room.messages),
            whatsappLink: room.whatsappLink ?? null,
            lastActivityAt: new Date(room.lastActivityAt),
          },
        });

        await tx.roomPlayer.deleteMany({
          where: {
            roomId: upsertedRoom.id,
            userId: { notIn: room.players.map((p) => p.id) },
          },
        });

        for (const player of room.players) {
          await tx.roomPlayer.upsert({
            where: {
              roomId_userId: {
                roomId: upsertedRoom.id,
                userId: player.id,
              },
            },
            update: {
              username: player.username,
              avatarId: player.avatarId,
              photoUrl: player.photoUrl ?? null,
              jerseyNumber: player.jerseyNumber,
              level: player.level,
              teamId: player.teamId ?? null,
              isHost: player.isHost,
              isReady: player.isReady,
              score: player.score,
              streak: player.streak,
              correctCount: player.correctCount,
              totalTimeMs: player.totalTimeMs,
              lastAnswerCorrect: player.lastAnswerCorrect,
              lastAnswerTimeMs: player.lastAnswerTimeMs,
            },
            create: {
              roomId: upsertedRoom.id,
              userId: player.id,
              username: player.username,
              avatarId: player.avatarId,
              photoUrl: player.photoUrl ?? null,
              jerseyNumber: player.jerseyNumber,
              level: player.level,
              teamId: player.teamId ?? null,
              isHost: player.isHost,
              isReady: player.isReady,
              score: player.score,
              streak: player.streak,
              correctCount: player.correctCount,
              totalTimeMs: player.totalTimeMs,
              lastAnswerCorrect: player.lastAnswerCorrect,
              lastAnswerTimeMs: player.lastAnswerTimeMs,
            },
          });
        }
      });
      return;
    }

    const store = loadLocalStore();
    store.rooms[room.code] = room;
    persistLocalStore();
  },

  async getRoomByCode(code: string): Promise<StoredRoomRecord | null> {
    const upper = code.trim().toUpperCase();
    const prisma = getPrismaClient();
    if (prisma) {
      const row = await prisma.room.findUnique({
        where: { code: upper },
        include: { players: { orderBy: { joinedAt: 'asc' } } },
      });
      if (!row) return null;
      return {
        id: row.id,
        code: row.code,
        hostId: row.hostId,
        status: row.status,
        config: {
          mode: row.mode,
          roomName: row.roomName,
          isTeamMode: row.isTeamMode,
          teamCount: row.teamCount as 2 | 3 | 4,
          teams: parseJsonRecord(row.teamsJson, undefined),
          questionSource: row.questionSource,
          moderatorSpectator: row.moderatorSpectator,
          categories: parseJsonRecord(row.categoriesJson, []),
          difficulty: row.difficulty as Difficulty | 'mix',
          questionCount: row.questionCount as MatchConfig['questionCount'],
          timePerQuestion: row.timePerQuestion as MatchConfig['timePerQuestion'],
          maxPlayers: row.maxPlayers,
        },
        players: row.players.map((p) => ({
          id: p.userId,
          username: p.username,
          avatarId: p.avatarId as AvatarStyleId,
          photoUrl: p.photoUrl ?? undefined,
          jerseyNumber: p.jerseyNumber,
          level: p.level,
          teamId: (p.teamId as LobbyPlayer['teamId']) ?? undefined,
          isHost: p.isHost,
          isBot: false,
          isReady: p.isReady,
          score: p.score,
          streak: p.streak,
          correctCount: p.correctCount,
          lastAnswerCorrect: p.lastAnswerCorrect,
          lastAnswerTimeMs: p.lastAnswerTimeMs,
          hasAnsweredCurrent: false,
          totalTimeMs: p.totalTimeMs,
        })),
        questionIds: parseJsonRecord(row.questionIdsJson, []),
        customQuestions: parseJsonRecord(row.customQuestionsJson, undefined),
        currentQuestionIndex: row.currentQuestionIndex,
        messages: parseJsonRecord<RoomChatMessage[]>(row.messagesJson, []),
        whatsappLink: row.whatsappLink ?? null,
        createdAt: row.createdAt.toISOString(),
        lastActivityAt: row.lastActivityAt.toISOString(),
      };
    }

    const store = loadLocalStore();
    return store.rooms[upper] || null;
  },

  async listPublicRooms(): Promise<
    Array<{
      code: string;
      name: string;
      playerCount: number;
      maxPlayers: number;
      questionCount: number;
      isTeamMode: boolean;
      status: RoomState['status'];
    }>
  > {
    const prisma = getPrismaClient();
    if (prisma) {
      const rows = await prisma.room.findMany({
        where: { mode: 'multiplayer', status: 'lobby' },
        include: { players: { select: { id: true } } },
        orderBy: { lastActivityAt: 'desc' },
        take: 12,
      });
      return rows.map((r) => ({
        code: r.code,
        name: r.roomName,
        playerCount: r.players.length,
        maxPlayers: r.maxPlayers,
        questionCount: r.questionCount,
        isTeamMode: r.isTeamMode,
        status: r.status,
      }));
    }

    const store = loadLocalStore();
    return Object.values(store.rooms)
      .filter((r) => r.config.mode === 'multiplayer' && r.status === 'lobby')
      .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())
      .slice(0, 12)
      .map((r) => ({
        code: r.code,
        name: r.config.roomName,
        playerCount: r.players.length,
        maxPlayers: r.config.maxPlayers,
        questionCount: r.config.questionCount,
        isTeamMode: Boolean(r.config.isTeamMode),
        status: r.status,
      }));
  },

  async deleteInactiveRooms(maxAgeMs: number): Promise<number> {
    const cutoff = new Date(Date.now() - maxAgeMs);
    const prisma = getPrismaClient();
    if (prisma) {
      const res = await prisma.room.deleteMany({
        where: {
          lastActivityAt: { lt: cutoff },
        },
      });
      return res.count;
    }
    const store = loadLocalStore();
    let removed = 0;
    for (const [code, room] of Object.entries(store.rooms)) {
      if (new Date(room.lastActivityAt) < cutoff) {
        delete store.rooms[code];
        removed += 1;
      }
    }
    if (removed > 0) persistLocalStore();
    return removed;
  },

  // ---------------- COMPLETED GAMES, SCORES, HISTORY & BADGES ----------------
  async persistCompletedGame(params: {
    room: StoredRoomRecord;
    standings: LobbyPlayer[];
    reviewsByUser: Record<string, QuestionReview[]>;
  }): Promise<StoredCompletedGame> {
    const completedAt = new Date();
    const gameId = `game-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const xpEarnedByUser: Record<string, number> = {};
    const newBadgesByUser: Record<string, BadgeDefinition[]> = {};

    const participantIds = params.standings.map((p) => p.id);

    const prisma = getPrismaClient();
    if (prisma) {
      await prisma.$transaction(async (tx) => {
        await tx.game.create({
          data: {
            id: gameId,
            roomId: params.room.id,
            roomCode: params.room.code,
            mode: params.room.config.mode,
            configJson: toJsonRecord(params.room.config),
            standingsJson: toJsonRecord(params.standings),
            startedAt: new Date(params.room.createdAt),
            finishedAt: completedAt,
          },
        });

        for (let idx = 0; idx < params.standings.length; idx += 1) {
          const player = params.standings[idx];
          const rank = idx + 1;
          const reviews = params.reviewsByUser[player.id] || [];
          const correctCount = reviews.filter((r) => r.isCorrect).length;
          const isWin =
            params.room.config.mode === 'multiplayer'
              ? rank === 1
              : correctCount >= Math.ceil(Math.max(1, reviews.length) * 0.7);
          const xpEarned = Math.max(
            40,
            Math.round(player.score / 25) + (isWin ? 150 : 35),
          );
          xpEarnedByUser[player.id] = xpEarned;

          // Persist Answer rows (only for questions present in Question table)
          for (let qIdx = 0; qIdx < reviews.length; qIdx += 1) {
            const rev = reviews[qIdx];
            const qExists = await tx.question.findUnique({
              where: { id: rev.question.id },
              select: { id: true },
            });
            if (qExists) {
              await tx.answer.upsert({
                where: {
                  gameId_userId_questionIndex: {
                    gameId,
                    userId: player.id,
                    questionIndex: qIdx,
                  },
                },
                update: {},
                create: {
                  gameId,
                  userId: player.id,
                  questionId: rev.question.id,
                  questionIndex: qIdx,
                  selectedIndex: rev.selectedIndex,
                  isCorrect: rev.isCorrect,
                  pointsEarned: rev.pointsEarned,
                  timeTakenMs: rev.timeTakenMs,
                },
              });
            }
          }

          await tx.score.create({
            data: {
              gameId,
              userId: player.id,
              rank,
              score: player.score,
              correctCount,
              totalTimeMs: player.totalTimeMs,
              teamId: player.teamId ?? null,
              xpEarned,
            },
          });

          await tx.gameHistory.create({
            data: {
              userId: player.id,
              gameId,
              roomCode: params.room.code,
              mode: params.room.config.mode,
              categoriesJson: toJsonRecord(params.room.config.categories),
              difficulty: params.room.config.difficulty,
              score: player.score,
              correctCount,
              totalQuestions: reviews.length,
              rank,
              playerCount: participantIds.length,
              xpEarned,
              playedAt: completedAt,
            },
          });

          const userRow = await tx.user.findUnique({
            where: { id: player.id },
            include: { achievements: { select: { achievementId: true } } },
          });
          if (userRow) {
            const catCorrect = parseJsonRecord<Partial<Record<CategoryId, number>>>(
              userRow.categoryCorrectJson,
              {},
            );
            const catPlayed = parseJsonRecord<Partial<Record<CategoryId, number>>>(
              userRow.categoryPlayedJson,
              {},
            );
            const catBest = parseJsonRecord<Partial<Record<CategoryId, number>>>(
              userRow.categoryBestJson,
              {},
            );

            let maxStreak = userRow.bestStreak;
            let runningStreak = 0;
            let fastAnswers = userRow.fastAnswers;

            for (const r of reviews) {
              catPlayed[r.question.category] = (catPlayed[r.question.category] ?? 0) + 1;
              if (r.isCorrect) {
                runningStreak += 1;
                if (runningStreak > maxStreak) maxStreak = runningStreak;
                if (r.timeTakenMs <= 3000) fastAnswers += 1;
                catCorrect[r.question.category] = (catCorrect[r.question.category] ?? 0) + 1;
              } else {
                runningStreak = 0;
              }
            }
            for (const cat of params.room.config.categories) {
              if (player.score > (catBest[cat] ?? 0)) {
                catBest[cat] = player.score;
              }
            }

            const newXp = userRow.xp + xpEarned;
            const newLevel = calculateLevelFromXp(newXp).level;
            const draftProfile: UserProfile = {
              id: userRow.id,
              username: userRow.username,
              isGuest: userRow.isGuest,
              avatarId: userRow.avatarId as AvatarStyleId,
              jerseyNumber: userRow.jerseyNumber,
              favoriteClub: userRow.favoriteClub,
              xp: newXp,
              level: newLevel,
              unlockedBadges: userRow.achievements.map((a) => a.achievementId),
              stats: {
                matchesPlayed: userRow.matchesPlayed + 1,
                wins: userRow.wins + (isWin ? 1 : 0),
                totalAnswered: userRow.totalAnswered + reviews.length,
                totalCorrect: userRow.totalCorrect + correctCount,
                bestStreak: maxStreak,
                highestScore: Math.max(userRow.highestScore, player.score),
                fastAnswers,
                categoryCorrect: catCorrect,
                categoryPlayed: catPlayed,
                categoryBestScore: catBest,
              },
              history: [],
              friends: [],
              createdAt: userRow.createdAt.toISOString(),
            };

            const newlyUnlocked = evaluateNewlyUnlockedBadges(draftProfile);
            newBadgesByUser[player.id] = newlyUnlocked;

            await tx.user.update({
              where: { id: userRow.id },
              data: {
                xp: newXp,
                level: newLevel,
                matchesPlayed: draftProfile.stats.matchesPlayed,
                wins: draftProfile.stats.wins,
                totalAnswered: draftProfile.stats.totalAnswered,
                totalCorrect: draftProfile.stats.totalCorrect,
                bestStreak: maxStreak,
                highestScore: draftProfile.stats.highestScore,
                fastAnswers,
                categoryCorrectJson: toJsonRecord(catCorrect),
                categoryPlayedJson: toJsonRecord(catPlayed),
                categoryBestJson: toJsonRecord(catBest),
              },
            });

            for (const badge of newlyUnlocked) {
              await tx.userAchievement.upsert({
                where: {
                  userId_achievementId: {
                    userId: userRow.id,
                    achievementId: badge.id,
                  },
                },
                update: {},
                create: {
                  userId: userRow.id,
                  achievementId: badge.id,
                },
              });
            }
          }
        }
      });

      return {
        id: gameId,
        roomCode: params.room.code,
        mode: params.room.config.mode,
        config: params.room.config,
        standings: params.standings,
        questionReviewsByUser: params.reviewsByUser,
        xpEarnedByUser,
        newBadgesByUser,
        completedAt: completedAt.toISOString(),
      };
    }

    // Local server store fallback
    const store = loadLocalStore();
    for (let idx = 0; idx < params.standings.length; idx += 1) {
      const player = params.standings[idx];
      const rank = idx + 1;
      const reviews = params.reviewsByUser[player.id] || [];
      const correctCount = reviews.filter((r) => r.isCorrect).length;
      const isWin =
        params.room.config.mode === 'multiplayer'
          ? rank === 1
          : correctCount >= Math.ceil(Math.max(1, reviews.length) * 0.7);
      const xpEarned = Math.max(40, Math.round(player.score / 25) + (isWin ? 150 : 35));
      xpEarnedByUser[player.id] = xpEarned;

      const userIdx = store.users.findIndex((u) => u.id === player.id);
      if (userIdx >= 0) {
        const u = store.users[userIdx];
        const catCorrect = { ...u.stats.categoryCorrect };
        const catPlayed = { ...u.stats.categoryPlayed };
        const catBest = { ...u.stats.categoryBestScore };
        let maxStreak = u.stats.bestStreak;
        let runningStreak = 0;
        let fastAnswers = u.stats.fastAnswers;

        for (const r of reviews) {
          catPlayed[r.question.category] = (catPlayed[r.question.category] ?? 0) + 1;
          if (r.isCorrect) {
            runningStreak += 1;
            if (runningStreak > maxStreak) maxStreak = runningStreak;
            if (r.timeTakenMs <= 3000) fastAnswers += 1;
            catCorrect[r.question.category] = (catCorrect[r.question.category] ?? 0) + 1;
          } else {
            runningStreak = 0;
          }
        }
        for (const cat of params.room.config.categories) {
          if (player.score > (catBest[cat] ?? 0)) catBest[cat] = player.score;
        }

        const nextXp = u.xp + xpEarned;
        const nextLevel = calculateLevelFromXp(nextXp).level;
        const draft: StoredUserRecord = {
          ...u,
          xp: nextXp,
          level: nextLevel,
          stats: {
            matchesPlayed: u.stats.matchesPlayed + 1,
            wins: u.stats.wins + (isWin ? 1 : 0),
            totalAnswered: u.stats.totalAnswered + reviews.length,
            totalCorrect: u.stats.totalCorrect + correctCount,
            bestStreak: maxStreak,
            highestScore: Math.max(u.stats.highestScore, player.score),
            fastAnswers,
            categoryCorrect: catCorrect,
            categoryPlayed: catPlayed,
            categoryBestScore: catBest,
          },
          history: [
            {
              id: `hist-${Date.now()}-${idx}`,
              roomCode: params.room.code,
              mode: params.room.config.mode,
              categories: params.room.config.categories,
              difficulty: params.room.config.difficulty,
              score: player.score,
              correctCount,
              totalQuestions: reviews.length,
              rank,
              playerCount: participantIds.length,
              xpEarned,
              playedAt: completedAt.toISOString(),
            },
            ...u.history,
          ].slice(0, 25),
        };
        const newlyUnlocked = evaluateNewlyUnlockedBadges(draft);
        newBadgesByUser[player.id] = newlyUnlocked;
        draft.unlockedBadges = [...draft.unlockedBadges, ...newlyUnlocked.map((b) => b.id)];
        store.users[userIdx] = draft;
      }
    }

    const completed: StoredCompletedGame = {
      id: gameId,
      roomCode: params.room.code,
      mode: params.room.config.mode,
      config: params.room.config,
      standings: params.standings,
      questionReviewsByUser: params.reviewsByUser,
      xpEarnedByUser,
      newBadgesByUser,
      completedAt: completedAt.toISOString(),
    };
    store.completedGames[params.room.code] = completed;
    persistLocalStore();
    return completed;
  },

  async getMatchResultForUser(roomCode: string, userId: string): Promise<MatchResultSummary | null> {
    const upper = roomCode.trim().toUpperCase();
    const prisma = getPrismaClient();
    if (prisma) {
      const game = await prisma.game.findFirst({
        where: { roomCode: upper, finishedAt: { not: null } },
        orderBy: { finishedAt: 'desc' },
        include: {
          answers: {
            where: { userId },
            include: { question: true },
            orderBy: { questionIndex: 'asc' },
          },
          scores: { where: { userId } },
        },
      });
      if (!game) return null;
      const standings = parseJsonRecord<LobbyPlayer[]>(game.standingsJson, []);
      const config = parseJsonRecord<MatchConfig>(game.configJson, {
        mode: game.mode,
        roomName: `Salon ${upper}`,
        categories: ['clubs'],
        difficulty: 'mix',
        questionCount: 10,
        timePerQuestion: 15,
        maxPlayers: 12,
      });
      const reviews: QuestionReview[] = game.answers.map((a) => ({
        question: {
          id: a.question.id,
          category: a.question.categoryId as CategoryId,
          difficulty: a.question.difficulty as Difficulty,
          prompt: a.question.prompt,
          options: a.question.optionsJson as [string, string, string, string],
          correctIndex: a.question.correctIndex as 0 | 1 | 2 | 3,
          explanation: a.question.explanation,
          isCustom: a.question.isCustom,
          authorName: a.question.authorName ?? undefined,
        },
        selectedIndex: a.selectedIndex,
        isCorrect: a.isCorrect,
        pointsEarned: a.pointsEarned,
        timeTakenMs: a.timeTakenMs,
      }));
      return {
        roomCode: upper,
        mode: game.mode,
        config,
        standings,
        localPlayerId: userId,
        reviews,
        xpEarned: game.scores[0]?.xpEarned ?? 0,
        newlyUnlockedBadges: [],
        completedAt: (game.finishedAt || game.startedAt).toISOString(),
      };
    }

    const store = loadLocalStore();
    const g = store.completedGames[upper];
    if (!g) return null;
    return {
      roomCode: g.roomCode,
      mode: g.mode,
      config: g.config,
      standings: g.standings,
      localPlayerId: userId,
      reviews: g.questionReviewsByUser[userId] || [],
      xpEarned: g.xpEarnedByUser[userId] ?? 0,
      newlyUnlockedBadges: g.newBadgesByUser[userId] || [],
      completedAt: g.completedAt,
    };
  },
};
