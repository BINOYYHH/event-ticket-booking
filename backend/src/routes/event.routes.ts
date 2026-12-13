
import { Router } from 'express';
import {
  createEventController,
  getUpcomingEventsController,
  updateEventController,
  deleteEventController,
  addEventSeatsController,
  cancelEventController,
} from '../controllers/event.controller';

import {
  authenticate,
  authorizeAdmin,
} from '../middleware/auth.middleware';

const router = Router();

// Public route
router.get('/', getUpcomingEventsController);

// Admin routes
router.post(
  '/',
  authenticate,
  authorizeAdmin,
  createEventController,
);

router.patch(
  '/:id',
  authenticate,
  authorizeAdmin,
  updateEventController,
);

router.patch(
  '/:id/cancel',
  authenticate,
  authorizeAdmin,
  cancelEventController,
);

router.delete(
  '/:id',
  authenticate,
  authorizeAdmin,
  deleteEventController,
);

router.patch(
  '/:id/seats',
  authenticate,
  authorizeAdmin,
  addEventSeatsController,
);

export default router;
