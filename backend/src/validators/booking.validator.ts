
import { z } from 'zod';

export const createBookingSchema = z.object({
  eventId: z.string().uuid(),
  tickets: z.number().int().min(1, 'At least one ticket is required'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
