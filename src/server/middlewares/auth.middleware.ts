import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './error.middleware';

export interface AuthTokenPayload {
  sub: string;
  isGuest: boolean;
  type: 'access';
}

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        isGuest: boolean;
      };
    }
  }
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.jwtAccessSecret) as AuthTokenPayload;
  if (!decoded || decoded.type !== 'access' || !decoded.sub) {
    throw new AppError(401, 'Jeton d’accès invalide');
  }
  return decoded;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next(new AppError(401, 'Authentification requise'));
    return;
  }
  const token = header.slice(7).trim();
  if (!token) {
    next(new AppError(401, 'Authentification requise'));
    return;
  }
  try {
    const payload = verifyAccessToken(token);
    req.auth = { userId: payload.sub, isGuest: Boolean(payload.isGuest) };
    next();
  } catch {
    next(new AppError(401, 'Session expirée ou jeton invalide'));
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        req.auth = { userId: payload.sub, isGuest: Boolean(payload.isGuest) };
      } catch {
        // Ignore expired/invalid optional auth
      }
    }
  }
  next();
}

export function requireCsrfHeader(req: Request, _res: Response, next: NextFunction): void {
  const requestedWith = req.headers['x-requested-with'];
  if (requestedWith !== 'QuizArena') {
    next(new AppError(403, 'En-tête de sécurité manquant'));
    return;
  }
  next();
}
