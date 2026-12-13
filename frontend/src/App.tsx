
import { useEffect, useState } from 'react';
import { api, type User, type Event, type Booking } from './services/apiClient';

type AuthMode = 'login' | 'register';

export function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) as User : null;
  });

  const [mode, setMode] = useState<AuthMode>('login');
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState<'events' | 'bookings' | 'admin'>('events');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [filters, setFilters] = useState({
    name: '',
    venue: '',
    category: '',
    date: '',
    minPrice: '',
    maxPrice: '',
  });

  const [auth, setAuth] = useState({
    name: '',
    email: '',
    password: '',
  });

  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [tickets, setTickets] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [eventForm, setEventForm] = useState({
    eventCode: '',
    name: '',
    venue: '',
    category: '',
    date: '',
    ticketPrice: '',
    seatsAvailable: '',
  });

  const message = (text: string) => {
    setError('');
    setSuccess(text);
  };

  const handleError = (err: unknown) => {
    setSuccess('');
    setError(err instanceof Error ? err.message : 'Something went wrong');
  };

  const loadEvents = async () => {
    try {
      setLoading(true);

      const activeFilters = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value.trim() !== ''),
      );

      const result = await api.getEvents(activeFilters);
      setEvents(result.events);
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async () => {
    try {
      const result = await api.getMyBookings();
      setBookings(result.bookings);
    } catch (err) {
      handleError(err);
    }
  };

  useEffect(() => {
    if (user) {
      void loadEvents();
      void loadBookings();
    }
  }, [user]);

  const authenticate = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);

      const result = mode === 'login'
        ? await api.login({
            email: auth.email,
            password: auth.password,
          })
        : await api.register(auth);

      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));

      setUser(result.user);
      message('Welcome!');
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    setUser(null);
    setEvents([]);
    setBookings([]);
    setPage('events');
  };

  const book = async () => {
    if (!selectedEvent) return;

    try {
      await api.bookTickets(selectedEvent.id, tickets);

      setSelectedEvent(null);
      setTickets(1);

      message('Tickets booked successfully!');

      await loadEvents();
      await loadBookings();
    } catch (err) {
      handleError(err);
    }
  };

  const cancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    try {
      await api.cancelBooking(id);

      message('Booking cancelled successfully.');

      await loadBookings();
      await loadEvents();
    } catch (err) {
      handleError(err);
    }
  };

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        ...eventForm,
        date: new Date(eventForm.date).toISOString(),
        ticketPrice: Number(eventForm.ticketPrice),
        seatsAvailable: Number(eventForm.seatsAvailable),
      };

      if (editingId) {
        const { eventCode: _eventCode, ...updatePayload } = payload;

        await api.updateEvent(editingId, updatePayload);
        message('Event updated successfully.');
      } else {
        await api.createEvent(payload);
        message('Event created successfully.');
      }

      setEditingId(null);

      setEventForm({
        eventCode: '',
        name: '',
        venue: '',
        category: '',
        date: '',
        ticketPrice: '',
        seatsAvailable: '',
      });

      await loadEvents();
    } catch (err) {
      handleError(err);
    }
  };

  const editEvent = (event: Event) => {
    setEditingId(event.id);

    setEventForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: new Date(event.date).toISOString().slice(0, 16),
      ticketPrice: event.ticketPrice,
      seatsAvailable: String(event.seatsAvailable),
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteEvent = async (id: string) => {
    if (!window.confirm('Delete this event?')) return;

    try {
      await api.deleteEvent(id);

      message('Event deleted.');

      await loadEvents();
    } catch (err) {
      handleError(err);
    }
  };

  // Admin event cancellation
  const cancelEvent = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this event?')) {
      return;
    }

    try {
      await api.cancelEvent(id);

      message('Event cancelled successfully.');

      await loadEvents();
    } catch (err) {
      handleError(err);
    }
  };

  const addSeats = async (id: string) => {
    const value = window.prompt('How many seats would you like to add?');

    if (!value || !/^\d+$/.test(value) || Number(value) < 1) {
      return;
    }

    try {
      await api.addSeats(id, Number(value));

      message('Seats added successfully.');

      await loadEvents();
    } catch (err) {
      handleError(err);
    }
  };

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
        <form
          onSubmit={authenticate}
          className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 shadow-xl"
        >
          <div className="text-center">
            <div className="mb-3 text-4xl">🎟️</div>

            <h1 className="text-2xl font-bold text-slate-900">
              Event Ticket Booking
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              {mode === 'login'
                ? 'Sign in to continue'
                : 'Create your account'}
            </p>
          </div>

          {mode === 'register' && (
            <input
              required
              minLength={2}
              placeholder="Full name"
              className="field"
              value={auth.name}
              onChange={e =>
                setAuth({ ...auth, name: e.target.value })
              }
            />
          )}

          <input
            required
            type="email"
            placeholder="Email address"
            className="field"
            value={auth.email}
            onChange={e =>
              setAuth({ ...auth, email: e.target.value })
            }
          />

          <input
            required
            minLength={8}
            type="password"
            placeholder="Password"
            className="field"
            value={auth.password}
            onChange={e =>
              setAuth({ ...auth, password: e.target.value })
            }
          />

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <button disabled={loading} className="primary w-full">
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign in'
                : 'Register'}
          </button>

          <p className="text-center text-sm text-slate-600">
            {mode === 'login'
              ? "Don't have an account?"
              : 'Already registered?'}

            <button
              type="button"
              className="ml-1 font-semibold text-indigo-600"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
            >
              {mode === 'login' ? 'Register' : 'Sign in'}
            </button>
          </p>
        </form>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <h1 className="text-xl font-bold">🎟️ EventBook</h1>

          <nav className="flex flex-wrap items-center gap-2">
            <button
              className="nav-btn"
              onClick={() => setPage('events')}
            >
              Events
            </button>

            <button
              className="nav-btn"
              onClick={() => {
                setPage('bookings');
                void loadBookings();
              }}
            >
              My Bookings
            </button>

            {user.role === 'ADMIN' && (
              <button
                className="nav-btn"
                onClick={() => setPage('admin')}
              >
                Admin
              </button>
            )}

            <span className="px-2 text-sm text-slate-300">
              {user.name}
            </span>

            <button
              className="rounded-lg bg-red-500 px-3 py-2 text-sm font-semibold hover:bg-red-600"
              onClick={logout}
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-8">
        {error && (
          <div className="rounded-lg bg-red-100 p-3 text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg bg-green-100 p-3 text-green-700">
            {success}
          </div>
        )}

        {page === 'events' && (
          <>
            <section>
              <h2 className="text-3xl font-bold">
                Discover Events
              </h2>

              <p className="mt-1 text-slate-500">
                Find your next experience.
              </p>
            </section>

            <section className="grid gap-3 rounded-xl border bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  'name',
                  'venue',
                  'category',
                  'date',
                  'minPrice',
                  'maxPrice',
                ] as const
              ).map(key => (
                <input
                  key={key}
                  className="field"
                  type={key === 'date' ? 'date' : 'text'}
                  placeholder={{
                    name: 'Event name',
                    venue: 'Venue',
                    category: 'Category',
                    date: 'Event date',
                    minPrice: 'Minimum price',
                    maxPrice: 'Maximum price',
                  }[key]}
                  value={filters[key]}
                  onChange={e =>
                    setFilters({
                      ...filters,
                      [key]: e.target.value,
                    })
                  }
                />
              ))}

              <button
                className="primary"
                onClick={() => void loadEvents()}
              >
                Search events
              </button>

              <button
                className="secondary"
                onClick={() => {
                  setFilters({
                    name: '',
                    venue: '',
                    category: '',
                    date: '',
                    minPrice: '',
                    maxPrice: '',
                  });

                  setTimeout(() => {
                    void api.getEvents({})
                      .then(r => setEvents(r.events))
                      .catch(handleError);
                  }, 0);
                }}
              >
                Clear filters
              </button>
            </section>

            {loading ? (
              <p>Loading events...</p>
            ) : (
              <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {events.map(event => (
                  <article
                    key={event.id}
                    className="overflow-hidden rounded-xl border bg-white shadow-sm"
                  >
                    <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white">
                      <p className="text-xs uppercase tracking-widest">
                        {event.category}
                      </p>

                      <h3 className="mt-2 text-xl font-bold">
                        {event.name}
                      </h3>
                    </div>

                    <div className="space-y-2 p-5 text-sm text-slate-600">
                      <p>📍 {event.venue}</p>

                      <p>
                        📅 {new Date(event.date).toLocaleString()}
                      </p>

                      <p>🎟️ {event.seatsAvailable} seats available</p>

                      <p className="text-xl font-bold text-indigo-700">
                        ₹{Number(event.ticketPrice).toFixed(2)}
                      </p>

                      <button
                        disabled={event.seatsAvailable < 1}
                        className="primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => {
                          setSelectedEvent(event);
                          setTickets(1);
                        }}
                      >
                        {event.seatsAvailable > 0
                          ? 'Book tickets'
                          : 'Sold out'}
                      </button>

                      {user.role === 'ADMIN' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="secondary flex-1"
                            onClick={() => editEvent(event)}
                          >
                            Edit
                          </button>

                          <button
                            className="secondary flex-1"
                            onClick={() => void addSeats(event.id)}
                          >
                            Add seats
                          </button>

                          <button
                            className="rounded-lg bg-orange-100 px-3 py-2 text-orange-700 hover:bg-orange-200"
                            onClick={() =>
                              void cancelEvent(event.id)
                            }
                          >
                            Cancel event
                          </button>

                          <button
                            className="rounded-lg border border-red-200 px-3 py-2 text-red-600"
                            onClick={() =>
                              void deleteEvent(event.id)
                            }
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}

                {events.length === 0 && (
                  <p className="text-slate-500">
                    No upcoming events found.
                  </p>
                )}
              </section>
            )}
          </>
        )}

        {page === 'bookings' && (
          <section className="space-y-5">
            <h2 className="text-3xl font-bold">My Bookings</h2>

            {bookings.map(booking => (
              <article
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-5 shadow-sm"
              >
                <div>
                  <h3 className="font-bold">
                    {booking.event.name}
                  </h3>

                  <p className="text-sm text-slate-500">
                    {booking.event.venue} ·{' '}
                    {new Date(booking.event.date).toLocaleString()}
                  </p>

                  <p className="mt-2 text-sm">
                    Tickets: {booking.tickets} · Total: ₹
                    {Number(booking.totalPrice).toFixed(2)}
                  </p>

                  <p
                    className={`mt-1 text-sm font-semibold ${
                      booking.status === 'CONFIRMED'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    {booking.status}
                  </p>
                </div>

                {booking.status === 'CONFIRMED' &&
                  new Date(booking.event.date) > new Date() && (
                    <button
                      className="rounded-lg bg-red-100 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-200"
                      onClick={() => void cancel(booking.id)}
                    >
                      Cancel booking
                    </button>
                  )}
              </article>
            ))}

            {bookings.length === 0 && (
              <p className="text-slate-500">
                You haven't made any bookings yet.
              </p>
            )}
          </section>
        )}

        {page === 'admin' && user.role === 'ADMIN' && (
          <section className="space-y-6">
            <h2 className="text-3xl font-bold">
              Admin Dashboard
            </h2>

            <form
              onSubmit={saveEvent}
              className="grid gap-3 rounded-xl border bg-white p-5 shadow-sm sm:grid-cols-2"
            >
              <h3 className="text-xl font-bold sm:col-span-2">
                {editingId ? 'Update event' : 'Create event'}
              </h3>

              {Object.entries(eventForm).map(([key, value]) => (
                <input
                  key={key}
                  required
                  className="field"
                  placeholder={
                    key === 'eventCode' ? 'Event code' : key
                  }
                  type={key === 'date' ? 'datetime-local' : 'text'}
                  value={value}
                  onChange={e =>
                    setEventForm({
                      ...eventForm,
                      [key]: e.target.value,
                    })
                  }
                />
              ))}

              <button className="primary sm:col-span-2">
                {editingId ? 'Save changes' : 'Create event'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="secondary sm:col-span-2"
                  onClick={() => {
                    setEditingId(null);

                    setEventForm({
                      eventCode: '',
                      name: '',
                      venue: '',
                      category: '',
                      date: '',
                      ticketPrice: '',
                      seatsAvailable: '',
                    });
                  }}
                >
                  Stop editing
                </button>
              )}
            </form>

            <p className="text-sm text-slate-500">
              Manage events from the Events page using the Edit,
              Add seats, Cancel event and Delete controls.
            </p>
          </section>
        )}
      </main>

      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <section className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold">
              Book {selectedEvent.name}
            </h2>

            <p className="text-sm text-slate-500">
              ₹{Number(selectedEvent.ticketPrice).toFixed(2)} per ticket
            </p>

            <label className="block text-sm font-medium">
              Number of tickets
            </label>

            <input
              className="field"
              type="number"
              min="1"
              max={selectedEvent.seatsAvailable}
              value={tickets}
              onChange={e => setTickets(Number(e.target.value))}
            />

            <p className="font-bold">
              Total: ₹
              {(
                Number(selectedEvent.ticketPrice) * tickets
              ).toFixed(2)}
            </p>

            <div className="flex gap-3">
              <button
                className="primary flex-1"
                disabled={
                  tickets < 1 ||
                  tickets > selectedEvent.seatsAvailable
                }
                onClick={() => void book()}
              >
                Confirm booking
              </button>

              <button
                className="secondary"
                onClick={() => setSelectedEvent(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;