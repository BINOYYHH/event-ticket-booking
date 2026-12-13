
import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1),
  name: z.string().trim().min(2),
  venue: z.string().trim().min(2),
  category: z.string().trim().min(1),
  date: z.string().datetime(),
  ticketPrice: z.number().positive(),
  seatsAvailable: z.number().int().min(0),
});

export const updateEventSchema = createEventSchema
  .omit({ eventCode: true })
  .partial();

export const searchEventSchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.string().optional(),
  date: z.string().date().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
});

export const addSeatsSchema = z.object({
  seats: z.number().int().positive(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventInput = z.infer<typeof searchEventSchema>;
