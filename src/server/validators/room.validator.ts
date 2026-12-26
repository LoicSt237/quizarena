import { z } from 'zod';

const CATEGORIES = [
  'clubs',
  'joueurs',
  'histoire',
  'coupe-du-monde',
  'ligue-des-champions',
  'championnats-europeens',
  'football-africain',
  'can-selections',
  'football-camerounais',
  'transferts-mercato',
  'entraineurs-tactiques',
  'records-stats',
  'stades-competitions',
] as const;

const TEAM_IDS = ['team-emerald', 'team-sky', 'team-amber', 'team-violet'] as const;

export const createRoomSchema = z.object({
  mode: z.enum(['solo', 'multiplayer']).default('multiplayer'),
  isTeamMode: z.boolean().optional().default(false),
  teamCount: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional().default(2),
  teams: z
    .array(
      z.object({
        id: z.enum(TEAM_IDS),
        name: z.string().trim().min(2).max(40),
        colorHex: z.string().trim().min(4).max(20),
      }),
    )
    .max(4)
    .optional(),
  questionSource: z.enum(['official', 'custom', 'mixed']).optional().default('official'),
  customQuestionIds: z.array(z.string().trim().max(80)).max(50).optional(),
  moderatorSpectator: z.boolean().optional().default(false),
  roomName: z.string().trim().min(2).max(80).default('Arène QuizArena'),
  categories: z.array(z.enum(CATEGORIES)).min(1).max(13),
  difficulty: z.enum(['facile', 'moyen', 'difficile', 'expert', 'mix']).default('mix'),
  questionCount: z.coerce.number().int().min(1).max(20).default(10),
  timePerQuestion: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30)]).default(15),
  maxPlayers: z.coerce.number().int().min(1).max(20).default(12),
});

export const joinRoomParamsSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{4,8}$/, 'Code de salon invalide (4 à 8 caractères alphanumériques)'),
});

export const updateWhatsAppLinkSchema = z.object({
  whatsappLink: z
    .string()
    .trim()
    .max(320, 'Le lien WhatsApp est trop long (320 caractères maximum)')
    .nullable()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          const allowed = new Set([
            'call.whatsapp.com',
            'chat.whatsapp.com',
            'wa.me',
            'api.whatsapp.com',
          ]);
          return (
            parsed.protocol === 'https:' &&
            allowed.has(parsed.hostname.toLowerCase()) &&
            !parsed.username &&
            !parsed.password
          );
        } catch {
          return false;
        }
      },
      {
        message:
          'Lien invalide. Utilisez un lien HTTPS WhatsApp officiel (call.whatsapp.com, chat.whatsapp.com ou wa.me).',
      },
    ),
});

