import { z } from 'zod';

const AVATAR_IDS = [
  'striker-emerald',
  'playmaker-blue',
  'keeper-violet',
  'captain-gold',
  'lion-crimson',
  'maestro-cyan',
] as const;

export const safeImageUrlSchema = z
  .string()
  .max(700_000, 'Image trop volumineuse (max 500 Ko)')
  .refine(
    (val) =>
      val === '' ||
      /^https?:\/\//i.test(val) ||
      /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(val),
    'Format d’image non autorisé',
  );

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'Le pseudo doit contenir au moins 2 caractères')
    .max(30, 'Le pseudo ne doit pas dépasser 30 caractères')
    .regex(/^[a-zA-Z0-9À-ÿ_.\-\s]+$/, 'Caractères invalides dans le pseudo'),
  email: z.string().trim().email('Adresse e-mail invalide').max(180),
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .max(100),
  avatarId: z.enum(AVATAR_IDS).default('striker-emerald'),
  favoriteClub: z.string().trim().min(2).max(60).default('Canon Yaoundé'),
  jerseyNumber: z.coerce.number().int().min(1).max(99).default(10),
  customPhotoUrl: safeImageUrlSchema.optional(),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(2, 'Identifiant requis').max(180),
  password: z.string().min(1, 'Mot de passe requis').max(100),
});

export const guestSchema = z.object({
  username: z.string().trim().min(2).max(30).optional(),
  avatarId: z.enum(AVATAR_IDS).default('striker-emerald'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide').max(180),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Jeton invalide').max(200),
  newPassword: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .max(100),
});
