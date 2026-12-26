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

const DIFFICULTIES = ['facile', 'moyen', 'difficile', 'expert'] as const;

export const customQuestionSchema = z.object({
  id: z.string().trim().max(80).optional(),
  category: z.enum(CATEGORIES),
  difficulty: z.enum(DIFFICULTIES),
  prompt: z.string().trim().min(5, 'Question trop courte').max(500),
  options: z.tuple([
    z.string().trim().min(1).max(160),
    z.string().trim().min(1).max(160),
    z.string().trim().min(1).max(160),
    z.string().trim().min(1).max(160),
  ]),
  correctIndex: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  explanation: z.string().trim().max(500).default('Réponse validée par le modérateur de l’arène.'),
});
