
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  date: string;
  ticketPrice: string;
  seatsAvailable: number;
  status?: 'ACTIVE' | 'CANCELLED';
}

export interface EventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  date?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface Booking {
  id: string;
  tickets: number;
  totalPrice: string;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  event: Event;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem('token');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message ?? 'Something went wrong');
  }

  return data as T;
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  login: (input: { email: string; password: string }) =>
    request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getEvents: (filters: Record<string, string>) => {
    const params = new URLSearchParams(filters);
    return request<{ events: Event[] }>(`/events?${params}`);
  },

  createEvent: (input: EventInput) =>
    request<{ event: Event }>('/events', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updateEvent: (id: string, input: EventInput) =>
    request<{ event: Event }>(`/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),

  deleteEvent: (id: string) =>
    request(`/events/${id}`, { method: 'DELETE' }),

  cancelEvent: (id: string) =>
    request<{ message: string; event: Event }>(`/events/${id}/cancel`, {
      method: 'PATCH',
    }),

  addSeats: (id: string, seats: number) =>
    request(`/events/${id}/seats`, {
      method: 'PATCH',
      body: JSON.stringify({ seats }),
    }),

  bookTickets: (eventId: string, tickets: number) =>
    request<{ booking: Booking }>('/bookings', {
      method: 'POST',
      body: JSON.stringify({ eventId, tickets }),
    }),

  getMyBookings: () =>
    request<{ bookings: Booking[] }>('/bookings/my'),

  cancelBooking: (id: string) =>
    request(`/bookings/${id}/cancel`, { method: 'PATCH' }),
};
