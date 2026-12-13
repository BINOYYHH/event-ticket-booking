
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';

const app = createApp();

describe('Authentication API', () => {
  const testEmail = `auth-test-${Date.now()}@example.com`;
  const testPassword = 'TestPassword123';

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: testEmail },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: testEmail },
    });

    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: testEmail,
          password: testPassword,
        });

      expect(response.status).toBe(201);
      expect(response.body.message).toBe('Registration successful');
      expect(response.body.user.email).toBe(testEmail);
      expect(response.body.user.role).toBe('USER');
      expect(response.body.token).toBeDefined();
      expect(response.body.user.passwordHash).toBeUndefined();

      const savedUser = await prisma.user.findUnique({
        where: { email: testEmail },
      });

      expect(savedUser).not.toBeNull();
      expect(savedUser!.passwordHash).not.toBe(testPassword);

      const passwordMatches = await bcrypt.compare(
        testPassword,
        savedUser!.passwordHash,
      );

      expect(passwordMatches).toBe(true);
    });

    it('rejects registration with an invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'invalid-email',
          password: testPassword,
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('rejects registration with a short password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: testEmail,
          password: '123',
        });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
    });

    it('rejects duplicate email registration', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Another User',
          email: testEmail,
          password: testPassword,
        });

      expect(response.status).toBe(409);
      expect(response.body.message).toBe('Email is already registered');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns a JWT', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: testPassword,
        });

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Login successful');
      expect(response.body.user.email).toBe(testEmail);
      expect(response.body.token).toBeDefined();
      expect(response.body.user.passwordHash).toBeUndefined();
    });

    it('rejects an incorrect password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testEmail,
          password: 'WrongPassword123',
        });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Invalid email or password');
    });

    it('rejects an email that does not exist', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'unknown-user@example.com',
          password: testPassword,
        });

      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Invalid email or password');
    });
  });
});
