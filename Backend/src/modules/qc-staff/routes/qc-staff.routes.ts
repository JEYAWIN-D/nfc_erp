import { Router } from 'express';
import { QCStaffController } from '../controller/qc-staff.controller';

const router = Router();
const controller = new QCStaffController();

router.get('/stats', controller.getStats);
router.get('/available', controller.getAvailable);
router.get('/', controller.getAll);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.patch('/:id/presence', controller.updatePresence);
router.delete('/:id', controller.delete);

export default router;
