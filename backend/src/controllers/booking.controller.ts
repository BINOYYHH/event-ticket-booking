
import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import {
  createBooking,
  getUserBookings,
  cancelBooking,
} from '../services/booking.service';
import { createBookingSchema } from '../validators/booking.validator';

export const createBookingController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const input = createBookingSchema.parse(req.body);
    const booking = await createBooking(req.user!.userId, input);

    res.status(201).json({
      message: 'Booking created successfully',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserBookingsController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const bookings = await getUserBookings(req.user!.userId);

    res.status(200).json({
      message: 'Bookings fetched successfully',
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBookingController = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await cancelBooking(
      req.params['id']!,
      req.user!.userId,
    );

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
