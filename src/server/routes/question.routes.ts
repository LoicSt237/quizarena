import { Router } from 'express';
import { questionController } from '../controllers/question.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import { customQuestionSchema } from '../validators/question.validator';

const router = Router();

router.get('/categories', questionController.listCategories);
router.get('/questions', questionController.listOfficial);
router.get('/questions/custom', requireAuth, questionController.listCustom);
router.post('/questions/custom', requireAuth, validateBody(customQuestionSchema), questionController.saveCustom);
router.delete('/questions/custom/:id', requireAuth, questionController.deleteCustom);

export default router;
