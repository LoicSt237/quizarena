import type { Server, Socket } from 'socket.io';
import type { TeamId } from '../../types/game';
import { verifyAccessToken } from '../middlewares/auth.middleware';
import { GameManager } from './gameManager';

interface SocketAck {
  (res: { ok: boolean; error?: string }): void;
}

export function registerSocketHandlers(io: Server): GameManager {
  const gameManager = new GameManager(io);

  io.use((socket, next) => {
    const token =
      typeof socket.handshake.auth?.token === 'string'
        ? socket.handshake.auth.token
        : '';

    if (!token) {
      next(new Error('Authentification Socket.IO requise'));
      return;
    }

    try {
      const payload = verifyAccessToken(token);
      socket.data.userId = payload.sub;
      socket.data.isGuest = payload.isGuest;
      next();
    } catch {
      next(new Error('Session Socket.IO expirée ou invalide'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = String(socket.data.userId);

    socket.on('room:join', async (payload: { code: string }, ack?: SocketAck) => {
      try {
        const code = String(payload?.code || '').trim().toUpperCase();
        if (!code) throw new Error('Code de salon requis');
        await socket.join(code);
        await gameManager.joinSocketToRoom(socket.id, code, userId);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('room:sync', async (payload: { code: string }, ack?: SocketAck) => {
      try {
        const code = String(payload?.code || '').trim().toUpperCase();
        if (!code) throw new Error('Code de salon requis');
        await socket.join(code);
        await gameManager.syncRoomForSocket(socket.id, code, userId);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('room:leave', async (payload: { code: string }, ack?: SocketAck) => {
      try {
        const code = String(payload?.code || '').trim().toUpperCase();
        if (code) {
          await socket.leave(code);
          await gameManager.leaveRoom(socket.id, code, userId);
        }
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('room:chat', async (payload: { code: string; text: string }, ack?: SocketAck) => {
      try {
        await gameManager.sendChat(String(payload?.code || ''), userId, String(payload?.text || ''));
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('room:select_team', async (payload: { code: string; teamId: TeamId }, ack?: SocketAck) => {
      try {
        await gameManager.selectTeam(String(payload?.code || ''), userId, payload.teamId);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('room:rebalance_teams', async (payload: { code: string }, ack?: SocketAck) => {
      try {
        await gameManager.rebalanceTeams(String(payload?.code || ''), userId);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on(
      'room:update_whatsapp',
      async (payload: { code: string; whatsappLink?: string | null }, ack?: SocketAck) => {
        try {
          await gameManager.updateWhatsAppLink(
            String(payload?.code || ''),
            userId,
            payload?.whatsappLink ?? null,
          );
          ack?.({ ok: true });
        } catch (err) {
          ack?.({ ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on('room:rematch', async (payload: { code: string }, ack?: SocketAck) => {
      try {
        await gameManager.resetForRematch(String(payload?.code || ''), userId);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('room:start', async (payload: { code: string }, ack?: SocketAck) => {
      try {
        await gameManager.startMatch(String(payload?.code || ''), userId);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on(
      'game:submit_answer',
      async (payload: { code: string; questionIndex: number; selectedIndex: number }, ack?: SocketAck) => {
        try {
          await gameManager.submitAnswer(
            String(payload?.code || ''),
            userId,
            Number(payload?.questionIndex ?? -1),
            Number(payload?.selectedIndex ?? -1),
          );
          ack?.({ ok: true });
        } catch (err) {
          ack?.({ ok: false, error: (err as Error).message });
        }
      },
    );

    socket.on('game:next_question', async (payload: { code: string }, ack?: SocketAck) => {
      try {
        await gameManager.nextQuestion(String(payload?.code || ''), userId);
        ack?.({ ok: true });
      } catch (err) {
        ack?.({ ok: false, error: (err as Error).message });
      }
    });

    socket.on('disconnect', () => {
      void gameManager.handleDisconnect(socket.id, userId);
    });
  });

  return gameManager;
}
