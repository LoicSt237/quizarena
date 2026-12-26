import { BADGE_DEFINITIONS } from '../data/categories';
import { FOOTBALL_QUESTIONS } from '../data/questions';
import {
  AvatarStyleId,
  BadgeDefinition,
  CategoryId,
  Difficulty,
  LobbyPlayer,
  Question,
  QuestionSource,
  TeamDefinition,
  TeamId,
  UserProfile,
} from '../types/game';

export const DEFAULT_TEAMS: TeamDefinition[] = [
  { id: 'team-emerald', name: 'Lions Émeraude', colorHex: '#10B981' },
  { id: 'team-sky', name: 'Aigles Électriques', colorHex: '#38BDF8' },
  { id: 'team-amber', name: 'Titans Or', colorHex: '#F59E0B' },
  { id: 'team-violet', name: 'Panthères Néon', colorHex: '#A78BFA' },
];

export interface TeamStanding {
  team: TeamDefinition;
  totalScore: number;
  correctCount: number;
  memberCount: number;
  members: LobbyPlayer[];
  mvp: LobbyPlayer | null;
}

export function computeTeamStandings(
  players: LobbyPlayer[],
  teams: TeamDefinition[],
): TeamStanding[] {
  return teams
    .map((team) => {
      const members = players
        .filter((p) => p.teamId === team.id)
        .sort((a, b) => b.score - a.score);
      const totalScore = members.reduce((sum, p) => sum + p.score, 0);
      const correctCount = members.reduce((sum, p) => sum + p.correctCount, 0);
      return {
        team,
        totalScore,
        correctCount,
        memberCount: members.length,
        members,
        mvp: members[0] ?? null,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore);
}

export function pickSmallestTeamId(
  players: LobbyPlayer[],
  teams: TeamDefinition[],
): TeamId {
  let best = teams[0]?.id ?? 'team-emerald';
  let minCount = Infinity;
  for (const t of teams) {
    const count = players.filter((p) => p.teamId === t.id).length;
    if (count < minCount) {
      minCount = count;
      best = t.id;
    }
  }
  return best;
}

const BOT_ROSTER: Array<{ username: string; avatarId: AvatarStyleId; jerseyNumber: number; level: number }> = [
  { username: 'Kylian_93', avatarId: 'striker-emerald', jerseyNumber: 10, level: 12 },
  { username: 'LionsYaounde', avatarId: 'lion-crimson', jerseyNumber: 9, level: 15 },
  { username: 'TikiTakaPro', avatarId: 'playmaker-blue', jerseyNumber: 8, level: 9 },
  { username: 'MilaDribbling', avatarId: 'captain-gold', jerseyNumber: 7, level: 14 },
  { username: 'WallKeeper', avatarId: 'keeper-violet', jerseyNumber: 1, level: 8 },
  { username: 'MaestroZizou', avatarId: 'maestro-cyan', jerseyNumber: 5, level: 18 },
  { username: 'CAN_Legend', avatarId: 'striker-emerald', jerseyNumber: 11, level: 11 },
  { username: 'BernabeuKing', avatarId: 'captain-gold', jerseyNumber: 14, level: 16 },
  { username: 'AnfieldEcho', avatarId: 'lion-crimson', jerseyNumber: 4, level: 7 },
  { username: 'GegenpressFC', avatarId: 'playmaker-blue', jerseyNumber: 6, level: 10 },
  { username: 'DakarStriker', avatarId: 'striker-emerald', jerseyNumber: 19, level: 13 },
  { username: 'AtlasWarrior', avatarId: 'maestro-cyan', jerseyNumber: 2, level: 11 },
  { username: 'AbidjanStar', avatarId: 'captain-gold', jerseyNumber: 17, level: 9 },
  { username: 'SanSiroAce', avatarId: 'keeper-violet', jerseyNumber: 22, level: 12 },
  { username: 'SignalIduna', avatarId: 'playmaker-blue', jerseyNumber: 23, level: 6 },
  { username: 'OlembeGoal', avatarId: 'lion-crimson', jerseyNumber: 20, level: 14 },
  { username: 'MercatoScout', avatarId: 'maestro-cyan', jerseyNumber: 13, level: 8 },
  { username: 'Wembley90', avatarId: 'captain-gold', jerseyNumber: 16, level: 10 },
  { username: 'CairoPharaoh', avatarId: 'striker-emerald', jerseyNumber: 12, level: 15 },
];

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function selectQuestionsForMatch(
  categories: CategoryId[],
  difficulty: Difficulty | 'mix',
  count: number,
  customQuestions: Question[] = [],
  source: QuestionSource = 'official',
): Question[] {
  if (source === 'custom' && customQuestions.length > 0) {
    return shuffleArray(customQuestions).slice(0, Math.min(count, customQuestions.length));
  }

  const targetCategories =
    categories.length > 0 ? categories : (['clubs', 'joueurs', 'coupe-du-monde'] as CategoryId[]);

  let primaryPool = FOOTBALL_QUESTIONS.filter(
    (q) =>
      targetCategories.includes(q.category) &&
      (difficulty === 'mix' || q.difficulty === difficulty),
  );

  // Expand to all difficulties in selected categories if pool is smaller than requested count
  if (primaryPool.length < count) {
    const sameCategoryOtherDiff = FOOTBALL_QUESTIONS.filter(
      (q) => targetCategories.includes(q.category) && !primaryPool.some((p) => p.id === q.id),
    );
    primaryPool = [...primaryPool, ...shuffleArray(sameCategoryOtherDiff)];
  }

  // Fallback to remaining football questions so 15/20-question matches are always full
  if (primaryPool.length < count) {
    const rest = FOOTBALL_QUESTIONS.filter((q) => !primaryPool.some((p) => p.id === q.id));
    primaryPool = [...shuffleArray(primaryPool), ...shuffleArray(rest)];
  } else {
    primaryPool = shuffleArray(primaryPool);
  }

  if (source === 'mixed' && customQuestions.length > 0) {
    const customPicked = shuffleArray(customQuestions).slice(0, count);
    const remainingNeeded = Math.max(0, count - customPicked.length);
    return shuffleArray([...customPicked, ...primaryPool.slice(0, remainingNeeded)]);
  }

  return primaryPool.slice(0, count);
}

export function calculateQuestionPoints(
  isCorrect: boolean,
  timeTakenMs: number,
  timeLimitSec: number,
  streakBefore: number,
): number {
  if (!isCorrect) return 0;
  const maxMs = timeLimitSec * 1000;
  const clampedTime = Math.max(250, Math.min(maxMs, timeTakenMs));
  const speedRatio = Math.max(0, 1 - clampedTime / maxMs);
  const basePoints = 1000;
  const speedBonus = Math.round(speedRatio * 500);
  const streakMultiplier = 1 + Math.min(streakBefore, 5) * 0.15;
  return Math.round((basePoints + speedBonus) * streakMultiplier);
}

export function calculateLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  let level = 1;
  let remaining = Math.max(0, xp);
  let needed = 500;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = Math.round(500 + (level - 1) * 180);
  }

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
  };
}

export function getBadgeMetricValue(profile: UserProfile, key: BadgeDefinition['metricKey']): number {
  switch (key) {
    case 'totalCorrect':
      return profile.stats.totalCorrect;
    case 'canCorrect':
      return profile.stats.categoryCorrect['can-selections'] ?? 0;
    case 'bestStreak':
      return profile.stats.bestStreak;
    case 'uclCorrect':
      return profile.stats.categoryCorrect['ligue-des-champions'] ?? 0;
    case 'playersCorrect':
      return profile.stats.categoryCorrect['joueurs'] ?? 0;
    case 'cameroonCorrect':
      return profile.stats.categoryCorrect['football-camerounais'] ?? 0;
    case 'fastAnswers':
      return profile.stats.fastAnswers;
    case 'wins':
      return profile.stats.wins;
    default:
      return 0;
  }
}

export function evaluateNewlyUnlockedBadges(profile: UserProfile): BadgeDefinition[] {
  const newlyUnlocked: BadgeDefinition[] = [];
  for (const badge of BADGE_DEFINITIONS) {
    if (profile.unlockedBadges.includes(badge.id)) continue;
    const val = getBadgeMetricValue(profile, badge.metricKey);
    if (val >= badge.targetValue) {
      newlyUnlocked.push(badge);
    }
  }
  return newlyUnlocked;
}

export function createBotPlayer(existingUsernames: string[]): LobbyPlayer {
  const available = BOT_ROSTER.filter((b) => !existingUsernames.includes(b.username));
  const template =
    available.length > 0
      ? available[Math.floor(Math.random() * available.length)]
      : {
          username: `Player_${Math.floor(100 + Math.random() * 899)}`,
          avatarId: 'playmaker-blue' as AvatarStyleId,
          jerseyNumber: Math.floor(1 + Math.random() * 99),
          level: Math.floor(3 + Math.random() * 14),
        };

  return {
    id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    username: template.username,
    avatarId: template.avatarId,
    jerseyNumber: template.jerseyNumber,
    level: template.level,
    isHost: false,
    isBot: true,
    isReady: true,
    score: 0,
    streak: 0,
    correctCount: 0,
    lastAnswerCorrect: null,
    lastAnswerTimeMs: null,
    hasAnsweredCurrent: false,
    totalTimeMs: 0,
  };
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
