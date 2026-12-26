import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AvatarStyleId, UserProfile } from '../../types/game';
import { env } from '../config/env';
import { AppError } from '../middlewares/error.middleware';
import { repository, sanitizeUserProfile } from '../prisma/repository';

const BCRYPT_ROUNDS = 12;

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function signAccessToken(userId: string, isGuest: boolean): string {
  return jwt.sign(
    { sub: userId, isGuest, type: 'access' },
    env.jwtAccessSecret,
    { expiresIn: env.accessTokenTtl },
  );
}

async function issueTokens(userId: string, isGuest: boolean): Promise<{ accessToken: string; refreshToken: string }> {
  const accessToken = signAccessToken(userId, isGuest);
  const refreshToken = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + env.refreshTokenTtlDays * 24 * 60 * 60 * 1000);
  await repository.saveRefreshToken(userId, hashToken(refreshToken), expiresAt);
  return { accessToken, refreshToken };
}

export const authService = {
  async createGuest(usernameInput?: string, avatarId: AvatarStyleId = 'striker-emerald'): Promise<{
    user: UserProfile;
    accessToken: string;
    refreshToken: string;
  }> {
    const baseName = (usernameInput || '').trim().slice(0, 22) || 'Supporter';
    let candidate = baseName;
    const existing = await repository.getUserByUsername(candidate);
    if (existing) {
      candidate = `${baseName.slice(0, 18)}_${Math.floor(100 + Math.random() * 899)}`;
    }

    const created = await repository.createUser({
      username: candidate,
      passwordHash: null,
      isGuest: true,
      avatarId,
      jerseyNumber: 10,
      favoriteClub: 'Canon Yaoundé',
      xp: 320,
    });

    const tokens = await issueTokens(created.id, true);
    return {
      user: sanitizeUserProfile(created),
      ...tokens,
    };
  },

  async register(
    input: {
      username: string;
      email: string;
      password: string;
      avatarId: AvatarStyleId;
      favoriteClub: string;
      jerseyNumber: number;
      customPhotoUrl?: string;
    },
    currentUserId?: string,
  ): Promise<{ user: UserProfile; accessToken: string; refreshToken: string }> {
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanUsername = input.username.trim();

    const byEmail = await repository.getUserByEmail(cleanEmail);
    if (byEmail && byEmail.id !== currentUserId) {
      throw new AppError(409, 'Cette adresse e-mail est déjà utilisée');
    }

    const byUsername = await repository.getUserByUsername(cleanUsername);
    if (byUsername && byUsername.id !== currentUserId) {
      throw new AppError(409, 'Ce pseudonyme est déjà pris');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    // Upgrade existing guest seamlessly while preserving XP, stats, badges, and match history
    if (currentUserId) {
      const existingCurrent = await repository.getUserById(currentUserId);
      if (existingCurrent && existingCurrent.isGuest) {
        const upgraded = await repository.updateUser(currentUserId, {
          username: cleanUsername,
          email: cleanEmail,
          passwordHash,
          isGuest: false,
          avatarId: input.avatarId,
          favoriteClub: input.favoriteClub,
          jerseyNumber: input.jerseyNumber,
          ...(input.customPhotoUrl ? { customPhotoUrl: input.customPhotoUrl } : {}),
          xp: Math.max(600, existingCurrent.xp),
        });
        if (upgraded) {
          const tokens = await issueTokens(upgraded.id, false);
          return {
            user: sanitizeUserProfile(upgraded),
            ...tokens,
          };
        }
      }
    }

    const created = await repository.createUser({
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
      isGuest: false,
      avatarId: input.avatarId,
      favoriteClub: input.favoriteClub,
      jerseyNumber: input.jerseyNumber,
      customPhotoUrl: input.customPhotoUrl,
      xp: 600,
    });

    const tokens = await issueTokens(created.id, false);
    return {
      user: sanitizeUserProfile(created),
      ...tokens,
    };
  },

  async login(
    identifier: string,
    password: string,
  ): Promise<{ user: UserProfile; accessToken: string; refreshToken: string }> {
    const found = await repository.getUserByIdentifier(identifier);
    if (!found || !found.passwordHash || found.isGuest) {
      throw new AppError(401, 'Identifiants ou mot de passe incorrects');
    }

    const valid = await bcrypt.compare(password, found.passwordHash);
    if (!valid) {
      throw new AppError(401, 'Identifiants ou mot de passe incorrects');
    }

    const tokens = await issueTokens(found.id, false);
    return {
      user: sanitizeUserProfile(found),
      ...tokens,
    };
  },

  async refresh(rawRefreshToken?: string): Promise<{
    user: UserProfile;
    accessToken: string;
    refreshToken: string;
  }> {
    if (!rawRefreshToken) {
      throw new AppError(401, 'Session expirée');
    }
    const tokenHash = hashToken(rawRefreshToken);
    const stored = await repository.findValidRefreshToken(tokenHash);
    if (!stored) {
      throw new AppError(401, 'Session invalide ou expirée');
    }

    const user = await repository.getUserById(stored.userId);
    if (!user) {
      await repository.revokeRefreshToken(tokenHash);
      throw new AppError(401, 'Compte introuvable');
    }

    await repository.revokeRefreshToken(tokenHash);
    const tokens = await issueTokens(user.id, user.isGuest);
    return {
      user: sanitizeUserProfile(user),
      ...tokens,
    };
  },

  async logout(rawRefreshToken?: string): Promise<void> {
    if (rawRefreshToken) {
      await repository.revokeRefreshToken(hashToken(rawRefreshToken));
    }
  },

  async forgotPassword(email: string): Promise<{ message: string; devResetToken?: string }> {
    const user = await repository.getUserByEmail(email);
    const genericMessage =
      'Si un compte correspond à cette adresse e-mail, les instructions de réinitialisation ont été générées.';

    if (!user || user.isGuest) {
      return { message: genericMessage };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await repository.createPasswordResetToken(user.id, hashToken(rawToken), expiresAt);

    // Expose reset token only in non-production preview when no SMTP server is configured
    const canPreviewToken = !env.isProduction && !process.env.SMTP_HOST;
    return {
      message: genericMessage,
      ...(canPreviewToken ? { devResetToken: rawToken } : {}),
    };
  },

  async resetPassword(rawToken: string, newPassword: string): Promise<{ message: string }> {
    const consumed = await repository.consumePasswordResetToken(hashToken(rawToken));
    if (!consumed) {
      throw new AppError(400, 'Le jeton de réinitialisation est invalide ou expiré');
    }
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await repository.updateUser(consumed.userId, { passwordHash, isGuest: false });
    await repository.revokeAllUserRefreshTokens(consumed.userId);
    return { message: 'Mot de passe mis à jour avec succès. Vous pouvez vous connecter.' };
  },
};
