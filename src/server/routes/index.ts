import { Router } from 'express';
import { isUsingMySql } from '../prisma/client';
import { userController } from '../controllers/user.controller';
import { optionalAuth } from '../middlewares/auth.middleware';
import authRoutes from './auth.routes';
import questionRoutes from './question.routes';
import roomRoutes from './room.routes';
import userRoutes from './user.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    storage: isUsingMySql() ? 'mysql' : 'local-store',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.get('/leaderboard', optionalAuth, userController.getLeaderboard);
router.use('/', questionRoutes);
router.use('/rooms', roomRoutes);

export default router;
