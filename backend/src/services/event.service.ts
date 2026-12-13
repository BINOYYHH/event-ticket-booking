
import { prisma } from '../config/prisma';
import {
  CreateEventInput,
  UpdateEventInput,
  SearchEventInput,
} from '../validators/event.validator';

const appError = (message: string, statusCode: number) =>
  Object.assign(new Error(message), { statusCode });

export const createEvent = async (input: CreateEventInput) => {
  if (new Date(input.date) <= new Date()) {
    throw appError('Event date must be in the future', 400);
  }

  try {
    return await prisma.event.create({
      data: {
        ...input,
        date: new Date(input.date),
      },
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      throw appError('Event code already exists', 409);
    }
    throw error;
  }
};

export const getUpcomingEvents = async (filters: SearchEventInput) => {
  const now = new Date();

  const startDate = filters.date
    ? new Date(`${filters.date}T00:00:00.000Z`)
    : undefined;

  const endDate = startDate
    ? new Date(startDate.getTime() + 24 * 60 * 60 * 1000)
    : undefined;

  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    throw appError('Minimum price cannot exceed maximum price', 400);
  }

  return prisma.event.findMany({
    where: {
      status: 'ACTIVE',
      date: {
        gte: startDate && startDate > now ? startDate : now,
        ...(endDate && { lt: endDate }),
      },
      ...(filters.name && {
        name: { contains: filters.name, mode: 'insensitive' },
      }),
      ...(filters.venue && {
        venue: { contains: filters.venue, mode: 'insensitive' },
      }),
      ...(filters.category && {
        category: { contains: filters.category, mode: 'insensitive' },
      }),
      ...((filters.minPrice !== undefined ||
        filters.maxPrice !== undefined) && {
        ticketPrice: {
          ...(filters.minPrice !== undefined && {
            gte: filters.minPrice,
          }),
          ...(filters.maxPrice !== undefined && {
            lte: filters.maxPrice,
          }),
        },
      }),
    },
    orderBy: { date: 'asc' },
  });
};

export const updateEvent = async (
  id: string,
  input: UpdateEventInput,
) => {
  if (input.date && new Date(input.date) <= new Date()) {
    throw appError('Event date must be in the future', 400);
  }

  try {
    return await prisma.event.update({
      where: { id },
      data: {
        ...input,
        ...(input.date && { date: new Date(input.date) }),
      },
    });
  } catch (error: any) {
    if (error.code === 'P2025') {
      throw appError('Event not found', 404);
    }
    throw error;
  }
};

export const cancelEvent = async (id: string) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      throw appError('Event not found', 404);
    }

    if (event.status === 'CANCELLED') {
      throw appError('Event has already been cancelled', 400);
    }

    return await prisma.event.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  } catch (error: any) {
    if (error.statusCode) throw error;
    if (error.code === 'P2025') {
      throw appError('Event not found', 404);
    }
    throw error;
  }
};

export const deleteEvent = async (id: string) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });

    if (!event) {
      throw appError('Event not found', 404);
    }

    if (event._count.bookings > 0) {
      throw appError(
        'Cannot delete an event with bookings. Cancel the event instead.',
        409,
      );
    }

    return await prisma.event.delete({
      where: { id },
    });
  } catch (error: any) {
    if (error.statusCode) throw error;
    throw error;
  }
};

export const addEventSeats = async (id: string, seats: number) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      throw appError('Event not found', 404);
    }

    if (event.status === 'CANCELLED') {
      throw appError('Cannot add seats to a cancelled event', 400);
    }

    return await prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  } catch (error: any) {
    if (error.statusCode) throw error;
    throw error;
  }
};
