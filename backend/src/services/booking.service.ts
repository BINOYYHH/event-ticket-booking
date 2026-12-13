
import { prisma } from '../config/prisma';
import { CreateBookingInput } from '../validators/booking.validator';

const appError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

export const createBooking = async (
  userId: string,
  input: CreateBookingInput,
) => {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: input.eventId },
    });

    if (!event) {
      throw appError('Event not found', 404);
    }

    if (event.status === 'CANCELLED') {
      throw appError('Cannot book a cancelled event', 400);
    }

    if (event.date <= new Date()) {
      throw appError('Cannot book tickets for a past event', 400);
    }

    const updated = await tx.event.updateMany({
      where: {
        id: input.eventId,
        status: 'ACTIVE',
        date: { gt: new Date() },
        seatsAvailable: { gte: input.tickets },
      },
      data: {
        seatsAvailable: { decrement: input.tickets },
      },
    });

    if (updated.count === 0) {
      throw appError('Not enough tickets available or event is unavailable', 400);
    }

    const totalPrice = event.ticketPrice.mul(input.tickets);

    return tx.booking.create({
      data: {
        userId,
        eventId: input.eventId,
        tickets: input.tickets,
        totalPrice,
      },
      include: { event: true },
    });
  });
};

export const getUserBookings = async (userId: string) => {
  return prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
};

export const cancelBooking = async (
  bookingId: string,
  userId: string,
) => {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({
      where: {
        id: bookingId,
        userId,
      },
    });

    if (!booking) {
      throw appError('Booking not found', 404);
    }

    if (booking.status === 'CANCELLED') {
      throw appError('Booking has already been cancelled', 400);
    }

    const event = await tx.event.findUnique({
      where: { id: booking.eventId },
    });

    if (!event) {
      throw appError('Event not found', 404);
    }

    if (event.date <= new Date()) {
      throw appError('Cannot cancel after the event has started', 400);
    }

    const updated = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: 'CONFIRMED',
      },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    if (updated.count === 0) {
      throw appError('Booking has already been cancelled', 400);
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: {
        seatsAvailable: { increment: booking.tickets },
      },
    });

    return {
      message: 'Booking cancelled successfully',
      bookingId,
    };
  });
};
