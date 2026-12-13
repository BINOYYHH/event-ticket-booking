
import { Router } from 'express';
import { healthRouter } from './health.routes';
import authRouter from './auth.routes';
import eventRouter from './event.routes';
import bookingRouter from './booking.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/events', eventRouter);
apiRouter.use('/bookings', bookingRouter);

export { apiRouter };
