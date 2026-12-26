import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { optionalAuth, requireCsrfHeader } from '../middlewares/auth.middleware';
import { authLimiter, resetLimiter } from '../middlewares/rateLimit.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import {
  forgotPasswordSchema,
  guestSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validator';

const router = Router();

router.post('/guest', authLimiter, validateBody(guestSchema), authController.guest);
router.post('/register', authLimiter, optionalAuth, validateBody(registerSchema), authController.register);
router.post('/login', authLimiter, validateBody(loginSchema), authController.login);
router.post('/refresh', requireCsrfHeader, authController.refresh);
router.post('/logout', requireCsrfHeader, authController.logout);
router.post('/forgot-password', resetLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', resetLimiter, validateBody(resetPasswordSchema), authController.resetPassword);

export default router;
