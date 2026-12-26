import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { optionalAuth, requireAuth } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { updateProfileSchema } from '../validators/user.validator';

const router = Router();

router.get('/me', requireAuth, userController.getMe);
router.patch('/me', requireAuth, validateBody(updateProfileSchema), userController.updateMe);
router.get('/leaderboard', optionalAuth, userController.getLeaderboard);

export default router;
