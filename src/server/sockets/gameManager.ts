import type { Server } from 'socket.io';
import {
  LobbyPlayer,
  MatchResultSummary,
  Question,
  QuestionReview,
  RoomChatMessage,
  SocketGameStatePayload,
  SocketPublicQuestion,
  TeamId,
} from '../../types/game';
import { calculateQuestionPoints, pickSmallestTeamId } from '../../services/gameEngine';
import { repository, StoredRoomRecord } from '../prisma/repository';
import { roomService, toPublicRoomState } from '../services/room.service';

interface PlayerAnswerRecord {
  selectedIndex: number | null;
  isCorrect: boolean;
  pointsEarned: number;
  timeTakenMs: number;
}

interface ActiveSession {
  room: StoredRoomRecord;
  questions: Question[];
  phase: 'lobby' | 'countdown' | 'question' | 'reveal' | 'finished';
  countdownValue: number;
  questionStartedAt: number;
  questionDurationMs: number;
  nextAdvanceAt: number | null;
  questionTimer: ReturnType<typeof setTimeout> | null;
  revealTimer: ReturnType<typeof setTimeout> | null;
  countdownInterval: ReturnType<typeof setInterval> | null;
  hostGraceTimer: ReturnType<typeof setTimeout> | null;
  answersForCurrent: Map<string, PlayerAnswerRecord>;
  reviewsByUser: Record<string, QuestionReview[]>;
  summariesByUser: Record<string, MatchResultSummary>;
  userSockets: Map<string, Set<string>>;
}

const MULTIPLAYER_REVEAL_HOLD_MS = 8000;
const HOST_RECONNECT_GRACE_MS = 12000;

export class GameManager {
  private readonly io: Server;
  private readonly sessions = new Map<string, ActiveSession>();

  constructor(io: Server) {
    this.io = io;
  }

  private clearTimers(session: ActiveSession): void {
    if (session.questionTimer) {
      clearTimeout(session.questionTimer);
      session.questionTimer = null;
    }
    if (session.revealTimer) {
      clearTimeout(session.revealTimer);
      session.revealTimer = null;
    }
    if (session.countdownInterval) {
      clearInterval(session.countdownInterval);
      session.countdownInterval = null;
    }
  }

  private async ensureSession(codeInput: string): Promise<ActiveSession | null> {
    const code = codeInput.trim().toUpperCase();
    const existing = this.sessions.get(code);
    if (existing) return existing;

    const room = await repository.getRoomByCode(code);
    if (!room) return null;

    const session: ActiveSession = {
      room,
      questions: await this.resolveQuestions(room),
      phase: room.status === 'finished' ? 'finished' : 'lobby',
      countdownValue: 3,
      questionStartedAt: 0,
      questionDurationMs: room.config.timePerQuestion * 1000,
      nextAdvanceAt: null,
      questionTimer: null,
      revealTimer: null,
      countdownInterval: null,
      hostGraceTimer: null,
      answersForCurrent: new Map(),
      reviewsByUser: {},
      summariesByUser: {},
      userSockets: new Map(),
    };
    this.sessions.set(code, session);
    return session;
  }

  private async resolveQuestions(room: StoredRoomRecord): Promise<Question[]> {
    const all = await repository.listQuestions();
    const byId = new Map<string, Question>();
    for (const q of all) byId.set(q.id, q);
    for (const cq of room.customQuestions || []) byId.set(cq.id, cq);
    return room.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is Question => Boolean(q));
  }

  private getSortedStandings(players: LobbyPlayer[]): LobbyPlayer[] {
    return [...players].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.totalTimeMs - b.totalTimeMs;
    });
  }

  private sanitizePlayersForPhase(session: ActiveSession): LobbyPlayer[] {
    const isPlayingQuestion = session.phase === 'question';
    return session.room.players.map((p) => ({
      ...p,
      isConnected: (session.userSockets.get(p.id)?.size ?? 0) > 0,
      // Never expose correctness/points before official reveal
      lastAnswerCorrect: isPlayingQuestion ? null : p.lastAnswerCorrect,
      lastQuestionPoints: isPlayingQuestion ? undefined : p.lastQuestionPoints,
    }));
  }

  private buildPublicQuestion(q: Question | undefined): SocketPublicQuestion | null {
    if (!q) return null;
    return {
      id: q.id,
      category: q.category,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options: q.options,
      isCustom: q.isCustom,
      authorName: q.authorName,
    };
  }

  private buildGameStateForUser(session: ActiveSession, userId: string): SocketGameStatePayload {
    const currentQ = session.questions[session.room.currentQuestionIndex];
    const players = this.sanitizePlayersForPhase(session);
    const standings = this.getSortedStandings(players);
    const myAnswer = session.answersForCurrent.get(userId);

    return {
      roomCode: session.room.code,
      phase: session.phase,
      countdownValue: session.countdownValue,
      questionIndex: session.room.currentQuestionIndex,
      totalQuestions: session.questions.length,
      timeLimitSec: session.room.config.timePerQuestion,
      questionStartedAt: session.questionStartedAt,
      questionDurationMs: session.questionDurationMs,
      serverNow: Date.now(),
      question:
        session.phase === 'question' || session.phase === 'reveal'
          ? this.buildPublicQuestion(currentQ)
          : null,
      reveal:
        session.phase === 'reveal' && currentQ
          ? {
              correctIndex: currentQ.correctIndex,
              explanation: currentQ.explanation,
              nextAdvanceAt: session.nextAdvanceAt,
            }
          : null,
      mySelectedIndex: myAnswer ? myAnswer.selectedIndex : null,
      standings,
      summary: session.phase === 'finished' ? session.summariesByUser[userId] : undefined,
    };
  }

  private broadcastRoomState(session: ActiveSession): void {
    const sanitizedPlayers = this.sanitizePlayersForPhase(session);
    const baseRoom = {
      ...session.room,
      players: sanitizedPlayers,
    };
    for (const [userId, socketIds] of session.userSockets.entries()) {
      const publicRoom = toPublicRoomState(baseRoom, userId);
      for (const socketId of socketIds) {
        this.io.to(socketId).emit('room:state', publicRoom);
      }
    }
  }

  private broadcastGameState(session: ActiveSession): void {
    for (const [userId, socketIds] of session.userSockets.entries()) {
      const payload = this.buildGameStateForUser(session, userId);
      for (const socketId of socketIds) {
        this.io.to(socketId).emit('game:state', payload);
      }
    }
  }

  async joinSocketToRoom(socketId: string, codeInput: string, userId: string): Promise<ActiveSession> {
    const code = codeInput.trim().toUpperCase();
    let session = await this.ensureSession(code);

    const user = await repository.getUserById(userId);
    if (!user) {
      throw new Error('Utilisateur introuvable');
    }

    if (!session) {
      throw new Error(`Salon ${code} introuvable`);
    }

    const existingPlayer = session.room.players.find((p) => p.id === userId);
    if (!existingPlayer) {
      if (session.room.status !== 'lobby') {
        throw new Error('La partie a déjà commencé dans ce salon');
      }
      if (session.room.players.length >= session.room.config.maxPlayers) {
        throw new Error('Ce salon a atteint sa capacité maximale');
      }
      const activeTeams = session.room.config.isTeamMode ? session.room.config.teams : undefined;
      session.room.players.push({
        id: user.id,
        username: user.username,
        avatarId: user.avatarId,
        photoUrl: user.customPhotoUrl,
        jerseyNumber: user.jerseyNumber,
        level: user.level,
        teamId: activeTeams ? pickSmallestTeamId(session.room.players, activeTeams) : undefined,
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
        isConnected: true,
      });
      session.room.messages = [
        ...session.room.messages.slice(-24),
        {
          id: `msg-${Date.now()}`,
          senderName: 'Arbitre QuizArena',
          text: `${user.username} entre sur la pelouse.`,
          createdAt: new Date().toISOString(),
        },
      ];
    } else {
      session.room.players = session.room.players.map((p) =>
        p.id === userId
          ? {
              ...p,
              username: user.username,
              avatarId: user.avatarId,
              photoUrl: user.customPhotoUrl,
              jerseyNumber: user.jerseyNumber,
              level: user.level,
              isConnected: true,
            }
          : p,
      );
    }

    if (userId === session.room.hostId && session.hostGraceTimer) {
      clearTimeout(session.hostGraceTimer);
      session.hostGraceTimer = null;
    }

    if (!session.userSockets.has(userId)) {
      session.userSockets.set(userId, new Set());
    }
    session.userSockets.get(userId)!.add(socketId);

    session.room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(session.room);

    this.broadcastRoomState(session);
    if (session.phase !== 'lobby') {
      this.io.to(socketId).emit('game:state', this.buildGameStateForUser(session, userId));
    }

    return session;
  }

  async syncRoomForSocket(socketId: string, codeInput: string, userId: string): Promise<void> {
    const code = codeInput.trim().toUpperCase();
    const session = await this.ensureSession(code);
    if (!session) return;
    if (!session.userSockets.has(userId)) {
      session.userSockets.set(userId, new Set());
    }
    session.userSockets.get(userId)!.add(socketId);
    const sanitizedPlayers = this.sanitizePlayersForPhase(session);
    this.io.to(socketId).emit(
      'room:state',
      toPublicRoomState({ ...session.room, players: sanitizedPlayers }, userId),
    );
    if (session.phase !== 'lobby') {
      this.io.to(socketId).emit('game:state', this.buildGameStateForUser(session, userId));
    }
  }

  async leaveRoom(socketId: string, codeInput: string, userId: string): Promise<void> {
    const code = codeInput.trim().toUpperCase();
    const session = this.sessions.get(code);
    if (!session) return;

    const set = session.userSockets.get(userId);
    if (set) {
      set.delete(socketId);
      if (set.size > 0) return;
      session.userSockets.delete(userId);
    }

    if (session.phase === 'lobby') {
      const leaving = session.room.players.find((p) => p.id === userId);
      session.room.players = session.room.players.filter((p) => p.id !== userId);
      if (leaving) {
        session.room.messages = [
          ...session.room.messages.slice(-24),
          {
            id: `msg-${Date.now()}`,
            senderName: 'Arbitre QuizArena',
            text: `${leaving.username} a quitté le vestiaire.`,
            createdAt: new Date().toISOString(),
          },
        ];
      }
      if (session.room.hostId === userId && session.room.players.length > 0) {
        this.transferHostToNextPlayer(session);
      }
      session.room.lastActivityAt = new Date().toISOString();
      await repository.saveRoom(session.room);
      this.broadcastRoomState(session);
    } else {
      this.broadcastRoomState(session);
    }
  }

  async handleDisconnect(socketId: string, userId: string): Promise<void> {
    for (const session of this.sessions.values()) {
      const set = session.userSockets.get(userId);
      if (!set || !set.has(socketId)) continue;

      set.delete(socketId);
      if (set.size === 0) {
        session.userSockets.delete(userId);
        this.broadcastRoomState(session);

        if (session.room.hostId === userId && session.room.players.length > 1) {
          if (session.hostGraceTimer) clearTimeout(session.hostGraceTimer);
          session.hostGraceTimer = setTimeout(async () => {
            const stillDisconnected = (session.userSockets.get(userId)?.size ?? 0) === 0;
            if (stillDisconnected) {
              const transferred = this.transferHostToNextPlayer(session);
              if (transferred) {
                session.room.lastActivityAt = new Date().toISOString();
                await repository.saveRoom(session.room);
                this.broadcastRoomState(session);
              }
            }
          }, HOST_RECONNECT_GRACE_MS);
        }
      }
    }
  }

  private transferHostToNextPlayer(session: ActiveSession): boolean {
    const candidate =
      session.room.players.find(
        (p) => p.id !== session.room.hostId && (session.userSockets.get(p.id)?.size ?? 0) > 0,
      ) || session.room.players.find((p) => p.id !== session.room.hostId);

    if (!candidate) return false;
    session.room.hostId = candidate.id;
    session.room.players = session.room.players.map((p) => ({
      ...p,
      isHost: p.id === candidate.id,
    }));
    session.room.messages = [
      ...session.room.messages.slice(-24),
      {
        id: `msg-${Date.now()}`,
        senderName: 'Arbitre QuizArena',
        text: `${candidate.username} devient le nouvel hôte de l’arène.`,
        createdAt: new Date().toISOString(),
      },
    ];
    return true;
  }

  async sendChat(codeInput: string, userId: string, text: string): Promise<void> {
    const session = await this.ensureSession(codeInput);
    if (!session) throw new Error('Salon introuvable');
    const player = session.room.players.find((p) => p.id === userId);
    if (!player) throw new Error('Accès refusé à ce salon');
    const trimmed = text.trim().slice(0, 120);
    if (!trimmed) return;

    const msg: RoomChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      senderName: player.username,
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    session.room.messages = [...session.room.messages.slice(-24), msg];
    session.room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(session.room);
    this.broadcastRoomState(session);
  }

  async selectTeam(codeInput: string, userId: string, teamId: TeamId): Promise<void> {
    const updated = await roomService.selectTeam(codeInput, userId, teamId);
    const session = await this.ensureSession(codeInput);
    if (session) {
      session.room = updated;
      this.broadcastRoomState(session);
    }
  }

  async rebalanceTeams(codeInput: string, requesterId: string): Promise<void> {
    const updated = await roomService.rebalanceTeams(codeInput, requesterId);
    const session = await this.ensureSession(codeInput);
    if (session) {
      session.room = updated;
      this.broadcastRoomState(session);
    }
  }

  async updateWhatsAppLink(
    codeInput: string,
    requesterId: string,
    rawLink: string | null | undefined,
  ): Promise<void> {
    const updated = await roomService.updateWhatsAppLink(codeInput, requesterId, rawLink);
    const session = await this.ensureSession(codeInput);
    if (session) {
      session.room = updated;
      this.broadcastRoomState(session);
    }
  }

  async resetForRematch(codeInput: string, requesterId: string): Promise<void> {
    const updated = await roomService.resetRoomForRematch(codeInput, requesterId);
    const session = await this.ensureSession(codeInput);
    if (session) {
      this.clearTimers(session);
      session.room = updated;
      session.questions = await this.resolveQuestions(updated);
      session.phase = 'lobby';
      session.countdownValue = 3;
      session.answersForCurrent.clear();
      session.reviewsByUser = {};
      session.summariesByUser = {};
      this.broadcastRoomState(session);
      this.broadcastGameState(session);
    }
  }

  async startMatch(codeInput: string, requesterId: string): Promise<void> {
    const session = await this.ensureSession(codeInput);
    if (!session) throw new Error('Salon introuvable');
    if (session.room.hostId !== requesterId) {
      throw new Error('Seul l’hôte du salon peut lancer le coup d’envoi');
    }
    if (session.phase !== 'lobby' && session.phase !== 'finished') {
      return;
    }

    if (session.room.config.mode === 'multiplayer') {
      const minRequired = session.room.config.moderatorSpectator ? 2 : 2;
      if (session.room.players.length < minRequired) {
        throw new Error('Au moins 2 joueurs doivent être connectés dans le salon pour démarrer');
      }
    }

    this.clearTimers(session);
    session.questions = await this.resolveQuestions(session.room);
    if (session.questions.length === 0) {
      throw new Error('Aucune question disponible pour ce match');
    }

    session.room.status = 'countdown';
    session.room.currentQuestionIndex = 0;
    session.room.players = session.room.players.map((p) => ({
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
    session.reviewsByUser = {};
    for (const p of session.room.players) {
      session.reviewsByUser[p.id] = [];
    }
    session.summariesByUser = {};
    session.phase = 'countdown';
    session.countdownValue = 3;
    session.room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(session.room);

    this.broadcastRoomState(session);
    this.broadcastGameState(session);

    session.countdownInterval = setInterval(async () => {
      session.countdownValue -= 1;
      if (session.countdownValue > 0) {
        this.broadcastGameState(session);
      } else {
        if (session.countdownInterval) {
          clearInterval(session.countdownInterval);
          session.countdownInterval = null;
        }
        await this.beginQuestionPhase(session);
      }
    }, 850);
  }

  private async beginQuestionPhase(session: ActiveSession): Promise<void> {
    this.clearTimers(session);
    session.answersForCurrent.clear();
    session.room.status = 'playing';
    session.phase = 'question';
    session.questionStartedAt = Date.now();
    session.questionDurationMs = session.room.config.timePerQuestion * 1000;
    session.nextAdvanceAt = null;
    session.room.players = session.room.players.map((p) => ({
      ...p,
      hasAnsweredCurrent: false,
      lastAnswerCorrect: null,
      lastAnswerTimeMs: null,
      lastQuestionPoints: undefined,
    }));
    session.room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(session.room);

    this.broadcastRoomState(session);
    this.broadcastGameState(session);

    // Official authoritative server timer
    session.questionTimer = setTimeout(() => {
      void this.revealCurrentQuestion(session);
    }, session.questionDurationMs);
  }

  async submitAnswer(
    codeInput: string,
    userId: string,
    questionIndex: number,
    selectedIndex: number,
  ): Promise<void> {
    const session = await this.ensureSession(codeInput);
    if (!session) throw new Error('Salon introuvable');
    if (session.phase !== 'question') return;
    if (questionIndex !== session.room.currentQuestionIndex) return;
    if (session.answersForCurrent.has(userId)) {
      // Anti-cheat: strictly ignore duplicate answer submissions
      return;
    }

    const player = session.room.players.find((p) => p.id === userId);
    if (!player) return;

    const isSpectator = Boolean(session.room.config.moderatorSpectator && player.isHost);
    if (isSpectator) return;

    const currentQ = session.questions[session.room.currentQuestionIndex];
    if (!currentQ) return;

    const clampedIndex = Math.max(0, Math.min(3, Math.trunc(selectedIndex))) as 0 | 1 | 2 | 3;
    const rawElapsed = Date.now() - session.questionStartedAt;
    const timeTakenMs = Math.max(150, Math.min(session.questionDurationMs, rawElapsed));
    const isCorrect = clampedIndex === currentQ.correctIndex;
    const pointsEarned = calculateQuestionPoints(
      isCorrect,
      timeTakenMs,
      session.room.config.timePerQuestion,
      player.streak,
    );

    session.answersForCurrent.set(userId, {
      selectedIndex: clampedIndex,
      isCorrect,
      pointsEarned,
      timeTakenMs,
    });

    session.room.players = session.room.players.map((p) => {
      if (p.id !== userId) return p;
      return {
        ...p,
        hasAnsweredCurrent: true,
        lastAnswerCorrect: isCorrect,
        lastAnswerTimeMs: timeTakenMs,
        lastQuestionPoints: pointsEarned,
        score: p.score + pointsEarned,
        streak: isCorrect ? p.streak + 1 : 0,
        correctCount: p.correctCount + (isCorrect ? 1 : 0),
        totalTimeMs: p.totalTimeMs + timeTakenMs,
      };
    });

    // Notify room who locked in an answer without leaking correctness or points yet
    this.broadcastRoomState(session);
    this.broadcastGameState(session);

    // In solo mode, reveal right away so the player doesn't wait idly for the clock
    if (session.room.config.mode === 'solo') {
      await this.revealCurrentQuestion(session);
    }
  }

  private async revealCurrentQuestion(session: ActiveSession): Promise<void> {
    if (session.phase !== 'question') return;
    this.clearTimers(session);

    const currentQ = session.questions[session.room.currentQuestionIndex];
    if (!currentQ) return;

    const activePlayers = session.room.players.filter(
      (p) => !(session.room.config.moderatorSpectator && p.isHost),
    );

    // Penalize / record unanswered players cleanly on timer expiration
    session.room.players = session.room.players.map((p) => {
      const isSpectator = Boolean(session.room.config.moderatorSpectator && p.isHost);
      if (isSpectator) return p;

      const recorded = session.answersForCurrent.get(p.id);
      if (recorded) {
        if (!session.reviewsByUser[p.id]) session.reviewsByUser[p.id] = [];
        session.reviewsByUser[p.id].push({
          question: currentQ,
          selectedIndex: recorded.selectedIndex,
          isCorrect: recorded.isCorrect,
          pointsEarned: recorded.pointsEarned,
          timeTakenMs: recorded.timeTakenMs,
        });
        return p;
      }

      // Timed out
      if (!session.reviewsByUser[p.id]) session.reviewsByUser[p.id] = [];
      session.reviewsByUser[p.id].push({
        question: currentQ,
        selectedIndex: null,
        isCorrect: false,
        pointsEarned: 0,
        timeTakenMs: session.questionDurationMs,
      });

      return {
        ...p,
        hasAnsweredCurrent: true,
        lastAnswerCorrect: false,
        lastAnswerTimeMs: session.questionDurationMs,
        lastQuestionPoints: 0,
        streak: 0,
        totalTimeMs: p.totalTimeMs + session.questionDurationMs,
      };
    });

    session.phase = 'reveal';
    const isLast = session.room.currentQuestionIndex >= session.questions.length - 1;
    session.nextAdvanceAt =
      session.room.config.mode === 'multiplayer' && activePlayers.length > 0
        ? Date.now() + MULTIPLAYER_REVEAL_HOLD_MS
        : null;

    session.room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(session.room);

    this.broadcastRoomState(session);
    this.broadcastGameState(session);

    if (session.room.config.mode === 'multiplayer') {
      session.revealTimer = setTimeout(() => {
        if (isLast) {
          void this.finishMatch(session);
        } else {
          void this.advanceFromReveal(session);
        }
      }, MULTIPLAYER_REVEAL_HOLD_MS);
    }
  }

  async nextQuestion(codeInput: string, requesterId: string): Promise<void> {
    const session = await this.ensureSession(codeInput);
    if (!session) throw new Error('Salon introuvable');
    if (session.phase !== 'reveal') return;
    if (session.room.config.mode !== 'solo' && session.room.hostId !== requesterId) {
      throw new Error('Seul l’hôte peut passer à la question suivante');
    }

    const isLast = session.room.currentQuestionIndex >= session.questions.length - 1;
    if (isLast) {
      await this.finishMatch(session);
    } else {
      await this.advanceFromReveal(session);
    }
  }

  private async advanceFromReveal(session: ActiveSession): Promise<void> {
    if (session.phase !== 'reveal') return;
    session.room.currentQuestionIndex += 1;
    await this.beginQuestionPhase(session);
  }

  private async finishMatch(session: ActiveSession): Promise<void> {
    if (session.phase === 'finished') return;
    this.clearTimers(session);

    const activePlayers = session.room.players.filter(
      (p) => !(session.room.config.moderatorSpectator && p.isHost),
    );
    const standings = this.getSortedStandings(
      activePlayers.length > 0 ? activePlayers : session.room.players,
    );

    session.room.status = 'finished';
    session.phase = 'finished';
    session.nextAdvanceAt = null;
    session.room.lastActivityAt = new Date().toISOString();
    await repository.saveRoom(session.room);

    const completed = await repository.persistCompletedGame({
      room: session.room,
      standings,
      reviewsByUser: session.reviewsByUser,
    });

    for (const player of session.room.players) {
      session.summariesByUser[player.id] = {
        roomCode: session.room.code,
        mode: session.room.config.mode,
        config: session.room.config,
        standings,
        localPlayerId: player.id,
        reviews: session.reviewsByUser[player.id] || [],
        xpEarned: completed.xpEarnedByUser[player.id] ?? 0,
        newlyUnlockedBadges: completed.newBadgesByUser[player.id] || [],
        completedAt: completed.completedAt,
      };
    }

    this.broadcastRoomState(session);
    this.broadcastGameState(session);
  }

  pruneInactiveInMemorySessions(): void {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [code, session] of this.sessions.entries()) {
      const last = new Date(session.room.lastActivityAt).getTime();
      if (last < cutoff && session.userSockets.size === 0) {
        this.clearTimers(session);
        this.sessions.delete(code);
      }
    }
  }
}
