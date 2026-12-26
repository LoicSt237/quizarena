import {
  LobbyPlayer,
  MatchConfig,
  MatchResultSummary,
  Question,
  RoomState,
  TeamId,
} from '../../types/game';
import {
  DEFAULT_TEAMS,
  generateRoomCode,
  pickSmallestTeamId,
  shuffleArray,
} from '../../services/gameEngine';
import { AppError } from '../middlewares/error.middleware';
import { repository, StoredRoomRecord } from '../prisma/repository';
import { normalizeWhatsAppUrl } from '../../utils/whatsapp';

function pickMatchQuestionsFromBank(
  allQuestions: Question[],
  config: MatchConfig,
): Question[] {
  const officialPool = allQuestions.filter((q) => !q.isCustom);
  const customPoolAll = allQuestions.filter((q) => q.isCustom);
  const selectedCustom = config.customQuestionIds?.length
    ? customPoolAll.filter((q) => config.customQuestionIds!.includes(q.id))
    : customPoolAll;

  const source = config.questionSource ?? 'official';
  const count = config.questionCount;

  if (source === 'custom' && selectedCustom.length > 0) {
    return shuffleArray(selectedCustom).slice(0, Math.min(count, selectedCustom.length));
  }

  const targetCategories =
    config.categories.length > 0
      ? config.categories
      : (['clubs', 'joueurs', 'coupe-du-monde'] as MatchConfig['categories']);

  let primaryPool = officialPool.filter(
    (q) =>
      targetCategories.includes(q.category) &&
      (config.difficulty === 'mix' || q.difficulty === config.difficulty),
  );

  if (primaryPool.length < count) {
    const sameCategoryOtherDiff = officialPool.filter(
      (q) => targetCategories.includes(q.category) && !primaryPool.some((p) => p.id === q.id),
    );
    primaryPool = [...primaryPool, ...shuffleArray(sameCategoryOtherDiff)];
  }

  if (primaryPool.length < count) {
    const rest = officialPool.filter((q) => !primaryPool.some((p) => p.id === q.id));
    primaryPool = [...shuffleArray(primaryPool), ...shuffleArray(rest)];
  } else {
    primaryPool = shuffleArray(primaryPool);
  }

  if (source === 'mixed' && selectedCustom.length > 0) {
    const customPicked = shuffleArray(selectedCustom).slice(0, count);
    const remainingNeeded = Math.max(0, count - customPicked.length);
    return shuffleArray([...customPicked, ...primaryPool.slice(0, remainingNeeded)]);
  }

  return primaryPool.slice(0, count);
}

export function toPublicRoomState(room: StoredRoomRecord, viewerUserId?: string): RoomState {
  // Never leak correctIndex/explanation of custom questions inside lobby RoomState
  const safeCustom = room.customQuestions?.map((q) => ({
    ...q,
    correctIndex: 0 as const,
    explanation: '',
  }));
  const isAuthorizedMember = Boolean(
    viewerUserId &&
      (room.hostId === viewerUserId || room.players.some((p) => p.id === viewerUserId)),
  );
  const safeWhatsappLink =
    isAuthorizedMember && room.whatsappLink ? normalizeWhatsAppUrl(room.whatsappLink) : null;
  return {
    code: room.code,
    config: room.config,
    hostId: room.hostId,
    status: room.status,
    players: room.players,
    questionIds: room.questionIds,
    customQuestions: safeCustom,
    currentQuestionIndex: room.currentQuestionIndex,
    messages: room.messages,
    whatsappLink: isAuthorizedMember ? safeWhatsappLink : undefined,
    createdAt: room.createdAt,
  };
}

export const roomService = {
  async listPublicRooms() {
    return repository.listPublicRooms();
  },

  async createRoom(configInput: MatchConfig, hostId: string): Promise<StoredRoomRecord> {
    const host = await repository.getUserById(hostId);
    if (!host) {
      throw new AppError(404, 'Hôte introuvable');
    }

    const allQuestions = await repository.listQuestions();
    const selectedQuestions = pickMatchQuestionsFromBank(allQuestions, configInput);
    if (selectedQuestions.length === 0) {
      throw new AppError(400, 'Aucune question disponible pour cette configuration');
    }

    let code = generateRoomCode();
    for (let i = 0; i < 6; i += 1) {
      const existing = await repository.getRoomByCode(code);
      if (!existing) break;
      code = generateRoomCode();
    }

    const activeTeams = configInput.isTeamMode
      ? configInput.teams && configInput.teams.length >= 2
        ? configInput.teams
        : DEFAULT_TEAMS.slice(0, configInput.teamCount || 2)
      : undefined;

    const normalizedConfig: MatchConfig = {
      ...configInput,
      teams: activeTeams,
      questionCount: selectedQuestions.length as MatchConfig['questionCount'],
      maxPlayers: configInput.mode === 'solo' ? 1 : Math.min(20, Math.max(2, configInput.maxPlayers)),
    };

    const hostPlayer: LobbyPlayer = {
      id: host.id,
      username: host.username,
      avatarId: host.avatarId,
      photoUrl: host.customPhotoUrl,
      jerseyNumber: host.jerseyNumber,
      level: host.level,
      teamId: activeTeams ? activeTeams[0].id : undefined,
      isHost: true,
      isBot: false,
      isReady: true,
      score: 0,
      streak: 0,
      correctCount: 0,
      lastAnswerCorrect: null,
      lastAnswerTimeMs: null,
      hasAnsweredCurrent: false,
      totalTimeMs: 0,
    };

    const customUsed = selectedQuestions.filter((q) => q.isCustom);
    const nowIso = new Date().toISOString();

    const room: StoredRoomRecord = {
      id: `room-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      code,
      config: normalizedConfig,
      hostId: host.id,
      status: 'lobby',
      players: [hostPlayer],
      questionIds: selectedQuestions.map((q) => q.id),
      customQuestions: customUsed.length > 0 ? customUsed : undefined,
      currentQuestionIndex: 0,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderName: 'Arbitre QuizArena',
          text:
            normalizedConfig.mode === 'solo'
              ? 'Session d’entraînement prête. À toi de jouer !'
              : normalizedConfig.isTeamMode
                ? `Arène en équipe ${code} ouverte (${activeTeams?.length} équipes) !`
                : `Salon ${code} ouvert ! Partage le code pour inviter jusqu’à ${normalizedConfig.maxPlayers} joueurs.`,
          createdAt: nowIso,
        },
      ],
      createdAt: nowIso,
      lastActivityAt: nowIso,
    };

    await repository.saveRoom(room);
    return room;
  },

  async getRoom(code: string): Promise<StoredRoomRecord> {
    const room = await repository.getRoomByCode(code);
    if (!room) {
      throw new AppError(404, `Aucun salon trouvé avec le code ${code.toUpperCase()}`);
    }
    return room;
  },

  async joinRoom(code: string, userId: string): Promise<StoredRoomRecord> {
    const room = await this.getRoom(code);
    const user = await repository.getUserById(userId);
    if (!user) {
      throw new AppError(404, 'Joueur introuvable');
    }

    const existingPlayer = room.players.find((p) => p.id === user.id);
    if (existingPlayer) {
      room.players = room.players.map((p) =>
        p.id === user.id
          ? {
              ...p,
              username: user.username,
              avatarId: user.avatarId,
              photoUrl: user.customPhotoUrl,
              jerseyNumber: user.jerseyNumber,
              level: user.level,
            }
          : p,
      );
      room.lastActivityAt = new Date().toISOString();
      await repository.saveRoom(room);
      return room;
    }

    if (room.status !== 'lobby') {
      throw new AppError(409, 'La partie est déjà en cours ou terminée dans ce salon');
    }

    if (room.players.length >= room.config.maxPlayers) {
      throw new AppError(409, 'Ce salon est complet');
    }

    const activeTeams = room.config.isTeamMode ? room.config.teams : undefined;
    room.players.push({
      id: user.id,
      username: user.username,
      avatarId: user.avatarId,
      photoUrl: user.customPhotoUrl,
      jerseyNumber: user.jerseyNumber,
      level: user.level,
      teamId: activeTeams ? pickSmallestTeamId(room.players, activeTeams) : undefined,
      isHost: false,
      isBot: false,
      isReady: true,
      score: 0,
      streak: 0,
      correctCount: 0,
      lastAnswerCorrect: null,
      lastAnswerTimeMs: null,
      hasAnsweredCurrent: false,
      totalTimeMs: 0,
    });
    room.messages = [
      ...room.messages.slice(-24),
      {
        id: `msg-${Date.now()}`,
        senderName: 'Arbitre QuizArena',
        text: `${user.username} entre sur la pelouse.`,
        createdAt: new Date().toISOString(),
      },
    ];
    room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(room);
    return room;
  },

  async selectTeam(code: string, userId: string, teamId: TeamId): Promise<StoredRoomRecord> {
    const room = await this.getRoom(code);
    if (!room.config.isTeamMode || !room.config.teams?.some((t) => t.id === teamId)) {
      throw new AppError(400, 'Équipe invalide pour ce salon');
    }
    if (!room.players.some((p) => p.id === userId)) {
      throw new AppError(403, 'Vous ne faites pas partie de ce salon');
    }
    room.players = room.players.map((p) => (p.id === userId ? { ...p, teamId } : p));
    room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(room);
    return room;
  },

  async rebalanceTeams(code: string, requesterId: string): Promise<StoredRoomRecord> {
    const room = await this.getRoom(code);
    if (room.hostId !== requesterId) {
      throw new AppError(403, 'Seul l’hôte peut rééquilibrer les équipes');
    }
    const teams = room.config.teams;
    if (!teams || teams.length < 2) {
      throw new AppError(400, 'Mode équipe non activé');
    }
    room.players = room.players.map((p, idx) => ({
      ...p,
      teamId: teams[idx % teams.length].id,
    }));
    room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(room);
    return room;
  },

  async updateWhatsAppLink(
    code: string,
    requesterId: string,
    rawLink: string | null | undefined,
  ): Promise<StoredRoomRecord> {
    const room = await this.getRoom(code);
    if (room.hostId !== requesterId) {
      throw new AppError(403, 'Seul l’hôte du salon peut modifier le lien WhatsApp');
    }

    const cleaned = (rawLink ?? '').trim();
    let normalized: string | null = null;
    if (cleaned) {
      normalized = normalizeWhatsAppUrl(cleaned);
      if (!normalized) {
        throw new AppError(
          400,
          'Lien invalide. Utilisez un lien HTTPS WhatsApp officiel (call.whatsapp.com, chat.whatsapp.com ou wa.me).',
        );
      }
    }

    room.whatsappLink = normalized;
    room.messages = [
      ...room.messages.slice(-24),
      {
        id: `msg-${Date.now()}`,
        senderName: 'Arbitre QuizArena',
        text: normalized
          ? 'L’hôte a mis à jour le lien d’appel WhatsApp de groupe.'
          : 'L’hôte a retiré le lien d’appel WhatsApp du salon.',
        createdAt: new Date().toISOString(),
      },
    ];
    room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(room);
    return room;
  },

  async resetRoomForRematch(code: string, requesterId: string): Promise<StoredRoomRecord> {
    const room = await this.getRoom(code);
    if (room.hostId !== requesterId && room.config.mode !== 'solo') {
      throw new AppError(403, 'Seul l’hôte peut relancer une revanche');
    }
    const allQuestions = await repository.listQuestions();
    const newQuestions = pickMatchQuestionsFromBank(allQuestions, room.config);

    room.status = 'lobby';
    room.currentQuestionIndex = 0;
    room.questionIds = newQuestions.map((q) => q.id);
    const customUsed = newQuestions.filter((q) => q.isCustom);
    room.customQuestions = customUsed.length > 0 ? customUsed : undefined;
    room.players = room.players.map((p) => ({
      ...p,
      score: 0,
      streak: 0,
      correctCount: 0,
      lastAnswerCorrect: null,
      lastAnswerTimeMs: null,
      lastQuestionPoints: undefined,
      hasAnsweredCurrent: false,
      totalTimeMs: 0,
    }));
    room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(room);
    return room;
  },

  async getMatchResult(code: string, userId: string): Promise<MatchResultSummary> {
    const summary = await repository.getMatchResultForUser(code, userId);
    if (!summary) {
      throw new AppError(404, 'Résultats de partie introuvables');
    }
    return summary;
  },
};
