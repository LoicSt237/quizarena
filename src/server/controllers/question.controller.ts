import type { NextFunction, Request, Response } from 'express';
import { CategoryId, Difficulty } from '../../types/game';
import { questionService } from '../services/question.service';

export const questionController = {
  async listCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await questionService.getCategories();
      res.json({ categories });
    } catch (err) {
      next(err);
    }
  },

  async listOfficial(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = req.query.category as CategoryId | undefined;
      const difficulty = req.query.difficulty as Difficulty | undefined;
      const questions = await questionService.getOfficialQuestions({ category, difficulty });
      res.json({ questions });
    } catch (err) {
      next(err);
    }
  },

  async listCustom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const questions = await questionService.getCustomQuestions(req.auth?.userId);
      res.json({ questions });
    } catch (err) {
      next(err);
    }
  },

  async saveCustom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const question = await questionService.saveCustomQuestion(req.auth!.userId, req.body);
      res.status(201).json({ question });
    } catch (err) {
      next(err);
    }
  },

  async deleteCustom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await questionService.deleteCustomQuestion(String(req.params.id), req.auth!.userId);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
};
