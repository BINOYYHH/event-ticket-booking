
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { generateToken } from '../../src/utils/jwt';

const app = createApp();

describe('Events API', () => {
  const adminToken = generateToken({
    userId: 'test-admin',
    role: 'ADMIN',
  });

  const userToken = generateToken({
    userId: 'test-user',
    role: 'USER',
  });

  const headers = { Authorization: `Bearer ${adminToken}` };

  const eventCode = `EVT-${Date.now()}`;

  let eventId: string;

  const eventData = {
    eventCode,
    name: 'Test Music Festival',
    venue: 'Test Arena',
    category: 'Music',
    date: '2027-12-20T18:00:00.000Z',
    ticketPrice: 500,
    seatsAvailable: 100,
  };

  beforeAll(async () => {
    await prisma.event.deleteMany({ where: { eventCode } });
  });

  afterAll(async () => {
    await prisma.event.deleteMany({ where: { eventCode } });
    await prisma.$disconnect();
  });

  it('allows public users to fetch upcoming events', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('events');
    expect(response.body).toHaveProperty('count');
  });

  it('rejects event creation without authentication', async () => {
    const response = await request(app)
      .post('/api/events')
      .send(eventData);

    expect(response.status).toBe(401);
  });

  it('rejects event creation by a normal user', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(eventData);

    expect(response.status).toBe(403);
  });

  it('allows an admin to create an event', async () => {
    const response = await request(app)
      .post('/api/events')
      .set(headers)
      .send(eventData);

    expect(response.status).toBe(201);
    expect(response.body.event.name).toBe(eventData.name);
    expect(response.body.event.eventCode).toBe(eventCode);

    eventId = response.body.event.id;
  });

  it('rejects event creation with invalid data', async () => {
    const response = await request(app)
      .post('/api/events')
      .set(headers)
      .send({ ...eventData, ticketPrice: -100 });

    expect(response.status).toBe(400);
  });

  it('allows an admin to update an event', async () => {
    const response = await request(app)
      .patch(`/api/events/${eventId}`)
      .set(headers)
      .send({ name: 'Updated Music Festival' });

    expect(response.status).toBe(200);
    expect(response.body.event.name).toBe('Updated Music Festival');
  });

  it('allows an admin to add seats', async () => {
    const response = await request(app)
      .patch(`/api/events/${eventId}/seats`)
      .set(headers)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(150);
  });

  it('allows an admin to cancel an event', async () => {
    const response = await request(app)
      .patch(`/api/events/${eventId}/cancel`)
      .set(headers);

    expect(response.status).toBe(200);
    expect(response.body.event.status).toBe('CANCELLED');
  });

  it('does not include cancelled events in upcoming events', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);

    const cancelledEvent = response.body.events.find(
      (event: { id: string }) => event.id === eventId,
    );

    expect(cancelledEvent).toBeUndefined();
  });
});
