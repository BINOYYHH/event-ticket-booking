
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

const { mockApi } = vi.hoisted(() => {
  const mockFn = () => vi.fn<(...args: any[]) => Promise<any>>();

  return {
    mockApi: {
      login: mockFn(),
      register: mockFn(),
      getEvents: mockFn(),
      getMyBookings: mockFn(),
      bookTickets: mockFn(),
      cancelBooking: mockFn(),
      createEvent: mockFn(),
      updateEvent: mockFn(),
      deleteEvent: mockFn(),
      cancelEvent: mockFn(),
      addSeats: mockFn(),
    },
  };
});

vi.mock('./services/apiClient', () => ({
  api: mockApi,
}));

const user = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
  role: 'USER',
};

const admin = {
  id: 'admin-1',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'ADMIN',
};

const event = {
  id: 'event-1',
  eventCode: 'EVT001',
  name: 'Music Festival',
  venue: 'Test Arena',
  category: 'Music',
  date: '2099-12-20T18:00:00.000Z',
  ticketPrice: '500',
  seatsAvailable: 100,
  status: 'ACTIVE',
};

const booking = {
  id: 'booking-1',
  tickets: 2,
  totalPrice: '1000',
  status: 'CONFIRMED',
  event,
};

const login = async (account = user) => {
  localStorage.setItem('user', JSON.stringify(account));
  localStorage.setItem('token', 'test-token');

  mockApi.getEvents.mockResolvedValue({ events: [event] });
  mockApi.getMyBookings.mockResolvedValue({ bookings: [] });

  render(<App />);

  await screen.findByText('Music Festival');
};

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();

  mockApi.login.mockResolvedValue({ token: 'test-token', user });
  mockApi.register.mockResolvedValue({ token: 'test-token', user });
  mockApi.getEvents.mockResolvedValue({ events: [event] });
  mockApi.getMyBookings.mockResolvedValue({ bookings: [] });
  mockApi.bookTickets.mockResolvedValue({ booking });
  mockApi.cancelBooking.mockResolvedValue({ booking });
  mockApi.createEvent.mockResolvedValue({ event });
  mockApi.updateEvent.mockResolvedValue({ event });
  mockApi.deleteEvent.mockResolvedValue({});
  mockApi.cancelEvent.mockResolvedValue({ event });
  mockApi.addSeats.mockResolvedValue({ event });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Authentication', () => {
  it('renders the login page', () => {
    render(<App />);

    expect(screen.getByText('Sign in to continue')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Email address')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
  });

  it('switches to registration page', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByText('Create your account')).toBeInTheDocument();
  });

  it('switches back to login page', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByText('Sign in to continue')).toBeInTheDocument();
  });

  it('logs in successfully', async () => {
    render(<App />);

    fireEvent.change(screen.getByPlaceholderText('Email address'), {
      target: { value: 'test@example.com' },
    });

    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Music Festival')).toBeInTheDocument();
    expect(mockApi.login).toHaveBeenCalled();
    expect(localStorage.getItem('token')).toBe('test-token');
  });

  it('registers successfully', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Register' }));

    fireEvent.change(screen.getByPlaceholderText(/name/i), {
      target: { value: 'Test User' },
    });

    fireEvent.change(screen.getByPlaceholderText('Email address'), {
      target: { value: 'test@example.com' },
    });

    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText('Music Festival')).toBeInTheDocument();
    expect(mockApi.register).toHaveBeenCalled();
  });

  it('displays an error when login fails', async () => {
    mockApi.login.mockRejectedValue(new Error('Invalid credentials'));

    render(<App />);

    fireEvent.change(screen.getByPlaceholderText('Email address'), {
      target: { value: 'wrong@example.com' },
    });

    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'wrongpassword' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
  });
});

describe('Events', () => {
  it('displays events after login', async () => {
    await login();

    expect(screen.getByText('Music Festival')).toBeInTheDocument();
    expect(screen.getByText(/Test Arena/)).toBeInTheDocument();
  });

  it('displays an empty message when no events exist', async () => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', 'test-token');

    mockApi.getEvents.mockResolvedValue({ events: [] });
    mockApi.getMyBookings.mockResolvedValue({ bookings: [] });

    render(<App />);

    expect(
      await screen.findByText('No upcoming events found.')
    ).toBeInTheDocument();
  });

  it('searches events', async () => {
    await login();

    fireEvent.change(screen.getByPlaceholderText('Event name'), {
      target: { value: 'Music' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /search events/i })
    );

    await waitFor(() => {
      expect(mockApi.getEvents).toHaveBeenCalled();
    });
  });

  it('clears event filters', async () => {
    await login();

    const searchInput = screen.getByPlaceholderText('Event name');

    fireEvent.change(searchInput, {
      target: { value: 'Music' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /clear filters/i })
    );

    expect(searchInput).toHaveValue('');
  });
});

describe('Ticket Booking', () => {
  it('opens the booking dialog', async () => {
    await login();

    fireEvent.click(
      screen.getByRole('button', { name: /book tickets/i })
    );

    expect(screen.getByText(/confirm booking/i)).toBeInTheDocument();
  });

  it('updates total price when ticket quantity changes', async () => {
    await login();

    fireEvent.click(
      screen.getByRole('button', { name: /book tickets/i })
    );

    fireEvent.change(screen.getByRole('spinbutton'), {
      target: { value: '3' },
    });

    expect(screen.getByText(/1500/)).toBeInTheDocument();
  });

  it('books tickets successfully', async () => {
    await login();

    fireEvent.click(
      screen.getByRole('button', { name: /book tickets/i })
    );

    fireEvent.click(
      screen.getByRole('button', { name: /confirm booking/i })
    );

    await waitFor(() => {
      expect(mockApi.bookTickets).toHaveBeenCalledWith('event-1', 1);
    });
  });

  it('closes the booking dialog', async () => {
    await login();

    fireEvent.click(
      screen.getByRole('button', { name: /book tickets/i })
    );

    fireEvent.click(screen.getByRole('button', { name: /close/i }));

    expect(screen.queryByText(/confirm booking/i)).not.toBeInTheDocument();
  });

  it('does not allow booking when an event is sold out', async () => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', 'test-token');

    mockApi.getEvents.mockResolvedValue({
      events: [{ ...event, seatsAvailable: 0 }],
    });

    mockApi.getMyBookings.mockResolvedValue({ bookings: [] });

    render(<App />);

    expect(
      await screen.findByRole('button', { name: /sold out/i })
    ).toBeDisabled();
  });
});

describe('My Bookings', () => {
  it('displays booking history', async () => {
    await login();

    mockApi.getMyBookings.mockResolvedValue({
      bookings: [booking],
    });

    fireEvent.click(
      screen.getByRole('button', { name: /my bookings/i })
    );

    expect(await screen.findByText('Music Festival')).toBeInTheDocument();
  });

  it('displays empty bookings message', async () => {
    await login();

    mockApi.getMyBookings.mockResolvedValue({ bookings: [] });

    fireEvent.click(
      screen.getByRole('button', { name: /my bookings/i })
    );

    expect(
      await screen.findByText(/you haven't made any bookings yet/i)
    ).toBeInTheDocument();
  });

  it('shows confirmation before cancelling booking', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    await login();

    mockApi.getMyBookings.mockResolvedValue({
      bookings: [booking],
    });

    fireEvent.click(
      screen.getByRole('button', { name: /my bookings/i })
    );

    await screen.findByText('Music Festival');

    fireEvent.click(
      screen.getByRole('button', { name: /cancel booking/i })
    );

    expect(confirmSpy).toHaveBeenCalled();

    await waitFor(() => {
      expect(mockApi.cancelBooking).toHaveBeenCalled();
    });
  });

  it('does not cancel booking when confirmation is declined', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    await login();

    mockApi.getMyBookings.mockResolvedValue({
      bookings: [booking],
    });

    fireEvent.click(
      screen.getByRole('button', { name: /my bookings/i })
    );

    await screen.findByText('Music Festival');

    fireEvent.click(
      screen.getByRole('button', { name: /cancel booking/i })
    );

    expect(mockApi.cancelBooking).not.toHaveBeenCalled();
  });
});

describe('Admin', () => {
  it('shows admin navigation for admin users', async () => {
    await login(admin);

    expect(
      screen.getByRole('button', { name: /admin/i })
    ).toBeInTheDocument();
  });

  it('does not show admin navigation for normal users', async () => {
    await login(user);

    expect(
      screen.queryByRole('button', { name: /admin/i })
    ).not.toBeInTheDocument();
  });

  it('opens admin dashboard', async () => {
    await login(admin);

    fireEvent.click(
      screen.getByRole('button', { name: /admin/i })
    );

    expect(
      screen.getByRole('heading', { name: 'Create event' })
    ).toBeInTheDocument();
  });

  it('creates an event', async () => {
    await login(admin);

    fireEvent.click(
      screen.getByRole('button', { name: /admin/i })
    );

    fireEvent.change(screen.getByPlaceholderText('Event code'), {
      target: { value: 'EVT002' },
    });

    fireEvent.change(screen.getByPlaceholderText('name'), {
      target: { value: 'New Event' },
    });

    fireEvent.change(screen.getByPlaceholderText('venue'), {
      target: { value: 'New Arena' },
    });

    fireEvent.change(screen.getByPlaceholderText('category'), {
      target: { value: 'Music' },
    });

    fireEvent.change(screen.getByPlaceholderText('date'), {
      target: { value: '2099-12-25T18:00' },
    });

    fireEvent.change(screen.getByPlaceholderText('ticketPrice'), {
      target: { value: '500' },
    });

    fireEvent.change(screen.getByPlaceholderText('seatsAvailable'), {
      target: { value: '100' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /create event/i })
    );

    await waitFor(() => {
      expect(mockApi.createEvent).toHaveBeenCalled();
    });
  });

  it('deletes an event', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    await login(admin);

    fireEvent.click(
      screen.getByRole('button', { name: /delete/i })
    );

    await waitFor(() => {
      expect(mockApi.deleteEvent).toHaveBeenCalledWith('event-1');
    });
  });

  it('adds seats to an event', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('50');

    await login(admin);

    fireEvent.click(
      screen.getByRole('button', { name: /add seats/i })
    );

    await waitFor(() => {
      expect(mockApi.addSeats).toHaveBeenCalled();
    });
  });

  it('cancels an event', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    await login(admin);

    fireEvent.click(
      screen.getByRole('button', { name: /cancel event/i })
    );

    await waitFor(() => {
      expect(mockApi.cancelEvent).toHaveBeenCalledWith('event-1');
    });
  });
});

describe('Logout', () => {
  it('logs out and returns to login page', async () => {
    await login();

    fireEvent.click(
      screen.getByRole('button', { name: /logout/i })
    );

    expect(screen.getByText('Sign in to continue')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});
