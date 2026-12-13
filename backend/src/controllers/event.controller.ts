
import { Request, Response, NextFunction } from 'express';
import {
  createEvent,
  getUpcomingEvents,
  updateEvent,
  deleteEvent,
  addEventSeats,
  cancelEvent,
} from '../services/event.service';

import {
  createEventSchema,
  searchEventSchema,
  updateEventSchema,
  addSeatsSchema,
} from '../validators/event.validator';

export const createEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const input = createEventSchema.parse(req.body);
    const event = await createEvent(input);

    res.status(201).json({
      message: 'Event created successfully',
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const getUpcomingEventsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const filters = searchEventSchema.parse(req.query);
    const events = await getUpcomingEvents(filters);

    res.status(200).json({
      message: 'Upcoming events fetched successfully',
      count: events.length,
      events,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const input = updateEventSchema.parse(req.body);
    const event = await updateEvent(req.params['id']!, input);

    res.status(200).json({
      message: 'Event updated successfully',
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    await deleteEvent(req.params['id']!);

    res.status(200).json({
      message: 'Event deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const addEventSeatsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await addEventSeats(req.params['id']!, seats);

    res.status(200).json({
      message: 'Seats added successfully',
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const event = await cancelEvent(req.params['id']!);

    res.status(200).json({
      message: 'Event cancelled successfully',
      event,
    });
  } catch (error) {
    next(error);
  }
};
