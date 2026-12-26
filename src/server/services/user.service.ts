import { AvatarStyleId, LeaderboardEntry, UserProfile } from '../../types/game';
import { AppError } from '../middlewares/error.middleware';
import { repository, sanitizeUserProfile } from '../prisma/repository';

export const userService = {
  async getMe(userId: string): Promise<UserProfile> {
    const user = await repository.getUserById(userId);
    if (!user) {
      throw new AppError(404, 'Profil introuvable');
    }
    return sanitizeUserProfile(user);
  },

  async updateMe(
    userId: string,
    updates: {
      username?: string;
      email?: string;
      avatarId?: AvatarStyleId;
      favoriteClub?: string;
      jerseyNumber?: number;
      customPhotoUrl?: string | null;
      friends?: string[];
    },
  ): Promise<UserProfile> {
    const existing = await repository.getUserById(userId);
    if (!existing) {
      throw new AppError(404, 'Profil introuvable');
    }

    if (updates.username && updates.username !== existing.username) {
      const taken = await repository.getUserByUsername(updates.username);
      if (taken && taken.id !== userId) {
        throw new AppError(409, 'Ce pseudonyme est déjà utilisé');
      }
    }

    if (updates.email && updates.email.toLowerCase() !== existing.email?.toLowerCase()) {
      const taken = await repository.getUserByEmail(updates.email);
      if (taken && taken.id !== userId) {
        throw new AppError(409, 'Cette adresse e-mail est déjà associée à un compte');
      }
    }

    const updated = await repository.updateUser(userId, {
      ...updates,
      ...(updates.email ? { email: updates.email.toLowerCase() } : {}),
    });

    if (!updated) {
      throw new AppError(404, 'Impossible de mettre à jour le profil');
    }
    return sanitizeUserProfile(updated);
  },

  async getLeaderboard(currentUserId?: string): Promise<LeaderboardEntry[]> {
    return repository.listLeaderboard(currentUserId);
  },
};
