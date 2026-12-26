import type { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { authService } from '../services/auth.service';

function getRefreshCookieOptions(req: Request): CookieOptions {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    env.isProduction;

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/api/auth',
    maxAge: env.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    ...(isHttps ? { partitioned: true } : {}),
  } as CookieOptions;
}

export const authController = {
  async guest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { username, avatarId } = req.body;
      const result = await authService.createGuest(username, avatarId);
      res.cookie(env.refreshCookieName, result.refreshToken, getRefreshCookieOptions(req));
      res.status(201).json({ user: result.user, accessToken: result.accessToken });
    } catch (err) {
      next(err);
    }
  },

  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.register(req.body, req.auth?.userId);
      res.cookie(env.refreshCookieName, result.refreshToken, getRefreshCookieOptions(req));
      res.status(201).json({ user: result.user, accessToken: result.accessToken });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { identifier, password } = req.body;
      const result = await authService.login(identifier, password);
      res.cookie(env.refreshCookieName, result.refreshToken, getRefreshCookieOptions(req));
      res.json({ user: result.user, accessToken: result.accessToken });
    } catch (err) {
      next(err);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies?.[env.refreshCookieName] as string | undefined;
      const result = await authService.refresh(rawToken);
      res.cookie(env.refreshCookieName, result.refreshToken, getRefreshCookieOptions(req));
      res.json({ user: result.user, accessToken: result.accessToken });
    } catch (err) {
      res.clearCookie(env.refreshCookieName, getRefreshCookieOptions(req));
      next(err);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies?.[env.refreshCookieName] as string | undefined;
      await authService.logout(rawToken);
      res.clearCookie(env.refreshCookieName, getRefreshCookieOptions(req));
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.forgotPassword(req.body.email);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.resetPassword(req.body.token, req.body.newPassword);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};
