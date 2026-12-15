import request from 'supertest';
import { createApp } from './app';

describe('API Routes Integration (Jest + Supertest)', () => {
  const app = createApp();

  it('GET /api/unknown-route should return 404 with RealWorld error format', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      errors: {
        body: ['Route not found'],
      },
    });
  });

  it('POST /api/users with invalid payload should return 400 validation error', async () => {
    const response = await request(app)
      .post('/api/users')
      .send({ user: { email: 'not-an-email' } });

    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('errors.body');
  });

  it('POST /api/articles without token should return 401 Unauthorized', async () => {
    const response = await request(app)
      .post('/api/articles')
      .send({
        article: {
          title: 'Test',
          description: 'Desc',
          body: 'Body',
        },
      });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      errors: {
        body: ['Missing or invalid authorization token'],
      },
    });
  });
});
