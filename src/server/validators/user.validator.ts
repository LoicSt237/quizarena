import { z } from 'zod';
import { safeImageUrlSchema } from './auth.validator';

const AVATAR_IDS = [
  'striker-emerald',
  'playmaker-blue',
  'keeper-violet',
  'captain-gold',
  'lion-crimson',
  'maestro-cyan',
] as const;

export const updateProfileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'Le pseudo doit contenir au moins 2 caractères')
    .max(30, 'Le pseudo ne doit pas dépasser 30 caractères')
    .optional(),
  email: z.string().trim().email('Adresse e-mail invalide').max(180).optional(),
  avatarId: z.enum(AVATAR_IDS).optional(),
  favoriteClub: z.string().trim().min(2).max(60).optional(),
  jerseyNumber: z.coerce.number().int().min(1).max(99).optional(),
  customPhotoUrl: safeImageUrlSchema.nullable().optional(),
  friends: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
});
