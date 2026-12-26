import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { BADGE_DEFINITIONS, FOOTBALL_CATEGORIES } from '../src/data/categories';
import { FOOTBALL_QUESTIONS } from '../src/data/questions';

const prisma = new PrismaClient();

const SEED_RIVALS = [
  {
    id: 'rival-1',
    username: 'LionsYaounde',
    email: 'lions@quizarena.local',
    avatarId: 'lion-crimson',
    jerseyNumber: 9,
    favoriteClub: 'Canon Yaoundé',
    xp: 12450,
    level: 15,
    matchesPlayed: 48,
    wins: 38,
    totalAnswered: 480,
    totalCorrect: 422,
    bestStreak: 11,
    highestScore: 14800,
    fastAnswers: 94,
  },
  {
    id: 'rival-2',
    username: 'MaestroZizou',
    email: 'zizou@quizarena.local',
    avatarId: 'maestro-cyan',
    jerseyNumber: 5,
    favoriteClub: 'Real Madrid',
    xp: 16200,
    level: 18,
    matchesPlayed: 60,
    wins: 51,
    totalAnswered: 600,
    totalCorrect: 546,
    bestStreak: 14,
    highestScore: 16200,
    fastAnswers: 120,
  },
  {
    id: 'rival-3',
    username: 'Kylian_93',
    email: 'kylian@quizarena.local',
    avatarId: 'striker-emerald',
    jerseyNumber: 10,
    favoriteClub: 'Paris Saint-Germain',
    xp: 8900,
    level: 12,
    matchesPlayed: 38,
    wins: 27,
    totalAnswered: 380,
    totalCorrect: 319,
    bestStreak: 9,
    highestScore: 13100,
    fastAnswers: 78,
  },
  {
    id: 'rival-4',
    username: 'DakarStriker',
    email: 'dakar@quizarena.local',
    avatarId: 'captain-gold',
    jerseyNumber: 19,
    favoriteClub: 'Liverpool',
    xp: 9840,
    level: 13,
    matchesPlayed: 41,
    wins: 31,
    totalAnswered: 410,
    totalCorrect: 353,
    bestStreak: 10,
    highestScore: 13900,
    fastAnswers: 82,
  },
  {
    id: 'rival-5',
    username: 'TikiTakaPro',
    email: 'tikitaka@quizarena.local',
    avatarId: 'playmaker-blue',
    jerseyNumber: 8,
    favoriteClub: 'FC Barcelone',
    xp: 5600,
    level: 9,
    matchesPlayed: 28,
    wins: 16,
    totalAnswered: 280,
    totalCorrect: 221,
    bestStreak: 7,
    highestScore: 11200,
    fastAnswers: 45,
  },
  {
    id: 'rival-6',
    username: 'CairoPharaoh',
    email: 'cairo@quizarena.local',
    avatarId: 'striker-emerald',
    jerseyNumber: 11,
    favoriteClub: 'Al Ahly',
    xp: 11100,
    level: 14,
    matchesPlayed: 44,
    wins: 33,
    totalAnswered: 440,
    totalCorrect: 383,
    bestStreak: 12,
    highestScore: 14300,
    fastAnswers: 89,
  },
  {
    id: 'rival-7',
    username: 'WallKeeper',
    email: 'keeper@quizarena.local',
    avatarId: 'keeper-violet',
    jerseyNumber: 1,
    favoriteClub: 'AC Milan',
    xp: 3900,
    level: 7,
    matchesPlayed: 21,
    wins: 11,
    totalAnswered: 210,
    totalCorrect: 158,
    bestStreak: 6,
    highestScore: 9900,
    fastAnswers: 32,
  },
];

async function main() {
  console.log('Seeding QuizArena Football MySQL database...');

  for (let i = 0; i < FOOTBALL_CATEGORIES.length; i += 1) {
    const cat = FOOTBALL_CATEGORIES[i];
    await prisma.category.upsert({
      where: { id: cat.id },
      update: {
        name: cat.name,
        shortName: cat.shortName,
        description: cat.description,
        accentColor: cat.accentColor,
        iconKey: cat.iconKey,
        featuredStat: cat.featuredStat,
        sortOrder: i,
      },
      create: {
        id: cat.id,
        name: cat.name,
        shortName: cat.shortName,
        description: cat.description,
        accentColor: cat.accentColor,
        iconKey: cat.iconKey,
        featuredStat: cat.featuredStat,
        sortOrder: i,
      },
    });
  }

  for (const badge of BADGE_DEFINITIONS) {
    await prisma.achievement.upsert({
      where: { id: badge.id },
      update: {
        name: badge.name,
        description: badge.description,
        requirementLabel: badge.requirementLabel,
        accentColor: badge.accentColor,
        categoryRef: badge.categoryRef ?? null,
        targetValue: badge.targetValue,
        metricKey: badge.metricKey,
      },
      create: {
        id: badge.id,
        name: badge.name,
        description: badge.description,
        requirementLabel: badge.requirementLabel,
        accentColor: badge.accentColor,
        categoryRef: badge.categoryRef ?? null,
        targetValue: badge.targetValue,
        metricKey: badge.metricKey,
      },
    });
  }

  for (const q of FOOTBALL_QUESTIONS) {
    await prisma.question.upsert({
      where: { id: q.id },
      update: {
        categoryId: q.category,
        difficulty: q.difficulty,
        prompt: q.prompt,
        optionsJson: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        isCustom: false,
      },
      create: {
        id: q.id,
        categoryId: q.category,
        difficulty: q.difficulty,
        prompt: q.prompt,
        optionsJson: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        isCustom: false,
      },
    });
  }

  const defaultPassHash = await bcrypt.hash('QuizArena!2026', 12);
  for (const rival of SEED_RIVALS) {
    await prisma.user.upsert({
      where: { id: rival.id },
      update: {},
      create: {
        id: rival.id,
        username: rival.username,
        email: rival.email,
        passwordHash: defaultPassHash,
        isGuest: false,
        avatarId: rival.avatarId,
        jerseyNumber: rival.jerseyNumber,
        favoriteClub: rival.favoriteClub,
        xp: rival.xp,
        level: rival.level,
        matchesPlayed: rival.matchesPlayed,
        wins: rival.wins,
        totalAnswered: rival.totalAnswered,
        totalCorrect: rival.totalCorrect,
        bestStreak: rival.bestStreak,
        highestScore: rival.highestScore,
        fastAnswers: rival.fastAnswers,
        categoryCorrectJson: {},
        categoryPlayedJson: {},
        categoryBestJson: {},
        friendsJson: ['LionsYaounde', 'MaestroZizou', 'Kylian_93', 'DakarStriker'],
      },
    });
  }

  console.log(
    `Seeded ${FOOTBALL_CATEGORIES.length} categories, ${BADGE_DEFINITIONS.length} achievements, ${FOOTBALL_QUESTIONS.length} questions, and ${SEED_RIVALS.length} rival profiles.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
