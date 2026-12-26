export type Difficulty = 'facile' | 'moyen' | 'difficile' | 'expert';

export type CategoryId =
  | 'clubs'
  | 'joueurs'
  | 'histoire'
  | 'coupe-du-monde'
  | 'ligue-des-champions'
  | 'championnats-europeens'
  | 'football-africain'
  | 'can-selections'
  | 'football-camerounais'
  | 'transferts-mercato'
  | 'entraineurs-tactiques'
  | 'records-stats'
  | 'stades-competitions';

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  accentColor: string;
  iconKey: string;
  featuredStat: string;
}

export interface Question {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  isCustom?: boolean;
  authorName?: string;
}

export type TeamId = 'team-emerald' | 'team-sky' | 'team-amber' | 'team-violet';

export interface TeamDefinition {
  id: TeamId;
  name: string;
  colorHex: string;
}

export type QuestionSource = 'official' | 'custom' | 'mixed';

export type AvatarStyleId =
  | 'striker-emerald'
  | 'playmaker-blue'
  | 'keeper-violet'
  | 'captain-gold'
  | 'lion-crimson'
  | 'maestro-cyan';

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  requirementLabel: string;
  accentColor: string;
  categoryRef?: CategoryId;
  targetValue: number;
  metricKey:
    | 'totalCorrect'
    | 'canCorrect'
    | 'bestStreak'
    | 'uclCorrect'
    | 'playersCorrect'
    | 'wins'
    | 'cameroonCorrect'
    | 'fastAnswers';
}

export interface MatchHistoryItem {
  id: string;
  roomCode: string;
  mode: 'solo' | 'multiplayer';
  categories: CategoryId[];
  difficulty: Difficulty | 'mix';
  score: number;
  correctCount: number;
  totalQuestions: number;
  rank: number;
  playerCount: number;
  xpEarned: number;
  playedAt: string;
}

export interface UserStats {
  matchesPlayed: number;
  wins: number;
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  highestScore: number;
  fastAnswers: number;
  categoryCorrect: Partial<Record<CategoryId, number>>;
  categoryPlayed: Partial<Record<CategoryId, number>>;
  categoryBestScore: Partial<Record<CategoryId, number>>;
}

export interface UserProfile {
  id: string;
  username: string;
  email?: string;
  customPhotoUrl?: string;
  isGuest: boolean;
  avatarId: AvatarStyleId;
  jerseyNumber: number;
  favoriteClub: string;
  xp: number;
  level: number;
  unlockedBadges: string[];
  stats: UserStats;
  history: MatchHistoryItem[];
  friends: string[];
  createdAt: string;
}

export interface MatchConfig {
  mode: 'solo' | 'multiplayer';
  isTeamMode?: boolean;
  teamCount?: 2 | 3 | 4;
  teams?: TeamDefinition[];
  questionSource?: QuestionSource;
  customQuestionIds?: string[];
  moderatorSpectator?: boolean;
  roomName: string;
  categories: CategoryId[];
  difficulty: Difficulty | 'mix';
  questionCount: 5 | 10 | 15 | 20;
  timePerQuestion: 10 | 15 | 20 | 30;
  maxPlayers: number;
}

export interface LobbyPlayer {
  id: string;
  username: string;
  avatarId: AvatarStyleId;
  photoUrl?: string;
  jerseyNumber: number;
  level: number;
  teamId?: TeamId;
  isHost: boolean;
  isBot: boolean;
  isReady: boolean;
  score: number;
  streak: number;
  correctCount: number;
  lastAnswerCorrect: boolean | null;
  lastAnswerTimeMs: number | null;
  lastQuestionPoints?: number;
  hasAnsweredCurrent: boolean;
  totalTimeMs: number;
  isConnected?: boolean;
}

export interface SocketPublicQuestion {
  id: string;
  category: CategoryId;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  isCustom?: boolean;
  authorName?: string;
}

export interface SocketQuestionReveal {
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  nextAdvanceAt: number | null;
}

export interface SocketGameStatePayload {
  roomCode: string;
  phase: 'lobby' | 'countdown' | 'question' | 'reveal' | 'finished';
  countdownValue: number;
  questionIndex: number;
  totalQuestions: number;
  timeLimitSec: number;
  questionStartedAt: number;
  questionDurationMs: number;
  serverNow: number;
  question: SocketPublicQuestion | null;
  reveal: SocketQuestionReveal | null;
  mySelectedIndex: number | null;
  standings: LobbyPlayer[];
  summary?: MatchResultSummary;
}

export interface RoomChatMessage {
  id: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface RoomState {
  code: string;
  config: MatchConfig;
  hostId: string;
  status: 'lobby' | 'countdown' | 'playing' | 'finished';
  players: LobbyPlayer[];
  questionIds: string[];
  customQuestions?: Question[];
  currentQuestionIndex: number;
  messages: RoomChatMessage[];
  whatsappLink?: string | null;
  createdAt: string;
}

export interface QuestionReview {
  question: Question;
  selectedIndex: number | null;
  isCorrect: boolean;
  pointsEarned: number;
  timeTakenMs: number;
}

export interface MatchResultSummary {
  roomCode: string;
  mode: 'solo' | 'multiplayer';
  config: MatchConfig;
  standings: LobbyPlayer[];
  localPlayerId: string;
  reviews: QuestionReview[];
  xpEarned: number;
  newlyUnlockedBadges: BadgeDefinition[];
  completedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  avatarId: AvatarStyleId;
  photoUrl?: string;
  jerseyNumber: number;
  favoriteClub: string;
  level: number;
  xp: number;
  wins: number;
  accuracy: number;
  bestStreak: number;
  isFriend: boolean;
  isCurrentUser?: boolean;
}

export interface AppPreferences {
  reducedMotion: boolean;
  soundEnabled: boolean;
  phoneRankAlerts: boolean;
}
