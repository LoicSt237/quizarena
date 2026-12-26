import type { NextFunction, Request, Response } from 'express';
import { userService } from '../services/user.service';

export const userController = {
  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.getMe(req.auth!.userId);
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },

  async updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await userService.updateMe(req.auth!.userId, req.body);
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },

  async getLeaderboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const entries = await userService.getLeaderboard(req.auth?.userId);
      res.json({ entries });
    } catch (err) {
      next(err);
    }
  },
};
