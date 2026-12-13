
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { generateToken } from '../../src/utils/jwt';

const app = createApp();

describe('Bookings API', () => {
  const userId = 'booking-test-user';
  const otherUserId = 'booking-test-other-user';

  const userToken = generateToken({
    userId,
    role: 'USER',
  });

  const otherUserToken = generateToken({
    userId: otherUserId,
    role: 'USER',
  });

  const eventCode = `BOOK-${Date.now()}`;

  let eventId: string;
  let bookingId: string;

  const eventData = {
    eventCode,
    name: 'Booking Test Concert',
    venue: 'Booking Test Arena',
    category: 'Music',
    date: '2027-12-20T18:00:00.000Z',
    ticketPrice: 500,
    seatsAvailable: 10,
  };

  const userHeaders = {
    Authorization: `Bearer ${userToken}`,
  };

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: {
        id: { in: [userId, otherUserId] },
      },
    });

    await prisma.user.createMany({
      data: [
        {
          id: userId,
          name: 'Booking Test User',
          email: 'booking-test-user@example.com',
          passwordHash: 'test-hash',
        },
        {
          id: otherUserId,
          name: 'Other Test User',
          email: 'booking-test-other@example.com',
          passwordHash: 'test-hash',
        },
      ],
    });

    await prisma.event.deleteMany({
      where: { eventCode },
    });

    const event = await prisma.event.create({
      data: {
        ...eventData,
        date: new Date(eventData.date),
      },
    });

    eventId = event.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany({
      where: { eventId },
    });

    await prisma.event.deleteMany({
      where: { eventCode },
    });

    await prisma.user.deleteMany({
      where: {
        id: { in: [userId, otherUserId] },
      },
    });

    await prisma.$disconnect();
  });

  it('rejects booking without authentication', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .send({ eventId, tickets: 2 });

    expect(response.status).toBe(401);
  });

  it('rejects invalid booking data', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set(userHeaders)
      .send({ eventId, tickets: 0 });

    expect(response.status).toBe(400);
  });

  it('allows a user to book tickets', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set(userHeaders)
      .send({ eventId, tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking.tickets).toBe(2);

    bookingId = response.body.booking.id;
  });

  it('reduces available seats after booking', async () => {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.seatsAvailable).toBe(8);
  });

  it('rejects booking more tickets than available', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set(userHeaders)
      .send({ eventId, tickets: 100 });

    expect(response.status).toBe(400);
  });

  it('allows a user to view their bookings', async () => {
    const response = await request(app)
      .get('/api/bookings/my')
      .set(userHeaders);

    expect(response.status).toBe(200);
    expect(response.body.bookings.length).toBeGreaterThan(0);
  });

  it('does not allow another user to cancel the booking', async () => {
    const response = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set({
        Authorization: `Bearer ${otherUserToken}`,
      });

    expect(response.status).toBe(404);
  });

  it('allows the owner to cancel a booking', async () => {
    const response = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set(userHeaders);

    expect(response.status).toBe(200);
  });

  it('restores seats after cancellation', async () => {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.seatsAvailable).toBe(10);
  });

  it('does not allow cancelling the same booking twice', async () => {
    const response = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set(userHeaders);

    expect(response.status).toBe(400);
  });
});
