
import { Router } from 'express';
import {
  createBookingController,
  getUserBookingsController,
  cancelBookingController,
} from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', createBookingController);
router.get('/my', getUserBookingsController);
router.patch('/:id/cancel', cancelBookingController);

export default router;
