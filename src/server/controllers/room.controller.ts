import type { NextFunction, Request, Response } from 'express';
import { roomService, toPublicRoomState } from '../services/room.service';

export const roomController = {
  async listPublic(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rooms = await roomService.listPublicRooms();
      res.json({ rooms });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await roomService.createRoom(req.body, req.auth!.userId);
      res.status(201).json({ room: toPublicRoomState(room, req.auth!.userId) });
    } catch (err) {
      next(err);
    }
  },

  async getByCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await roomService.getRoom(String(req.params.code));
      res.json({ room: toPublicRoomState(room, req.auth!.userId) });
    } catch (err) {
      next(err);
    }
  },

  async join(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await roomService.joinRoom(String(req.params.code), req.auth!.userId);
      res.json({ room: toPublicRoomState(room, req.auth!.userId) });
    } catch (err) {
      next(err);
    }
  },

  async updateWhatsApp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await roomService.updateWhatsAppLink(
        String(req.params.code),
        req.auth!.userId,
        req.body?.whatsappLink ?? null,
      );
      res.json({ room: toPublicRoomState(room, req.auth!.userId) });
    } catch (err) {
      next(err);
    }
  },

  async rematch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await roomService.resetRoomForRematch(String(req.params.code), req.auth!.userId);
      res.json({ room: toPublicRoomState(room, req.auth!.userId) });
    } catch (err) {
      next(err);
    }
  },

  async getResults(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const summary = await roomService.getMatchResult(String(req.params.code), req.auth!.userId);
      res.json({ summary });
    } catch (err) {
      next(err);
    }
  },
};
