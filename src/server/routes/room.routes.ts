import { Router } from 'express';
import { roomController } from '../controllers/room.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validateBody, validateParams } from '../middlewares/validate.middleware';
import {
  createRoomSchema,
  joinRoomParamsSchema,
  updateWhatsAppLinkSchema,
} from '../validators/room.validator';

const router = Router();

router.get('/public', roomController.listPublic);
router.post('/', requireAuth, validateBody(createRoomSchema), roomController.create);
router.get('/:code', requireAuth, validateParams(joinRoomParamsSchema), roomController.getByCode);
router.post('/:code/join', requireAuth, validateParams(joinRoomParamsSchema), roomController.join);
router.patch(
  '/:code/whatsapp',
  requireAuth,
  validateParams(joinRoomParamsSchema),
  validateBody(updateWhatsAppLinkSchema),
  roomController.updateWhatsApp,
);
router.post('/:code/rematch', requireAuth, validateParams(joinRoomParamsSchema), roomController.rematch);
router.get('/:code/results', requireAuth, validateParams(joinRoomParamsSchema), roomController.getResults);

export default router;
