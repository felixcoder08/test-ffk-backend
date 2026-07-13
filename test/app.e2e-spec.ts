import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // Même configuration que dans main.ts
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/users/generate', () => {
    it('génère le nombre demandé et déclenche le téléchargement', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/users/generate?count=5')
        .expect(200);

      expect(response.headers['content-disposition']).toContain('attachment');
      const [first] = response.body as Record<string, unknown>[];
      expect(response.body).toHaveLength(5);
      expect(first).toHaveProperty('username');
      expect(first).toHaveProperty('email');
    });

    it('rejette un count invalide', async () => {
      await request(app.getHttpServer())
        .get('/api/users/generate?count=0')
        .expect(400);
    });
  });

  describe('Endpoints protégés', () => {
    it('GET /api/users/me sans token → 401', async () => {
      await request(app.getHttpServer()).get('/api/users/me').expect(401);
    });

    it('GET /api/users/:username avec token invalide → 401', async () => {
      await request(app.getHttpServer())
        .get('/api/users/someone')
        .set('Authorization', 'Bearer not-a-jwt')
        .expect(401);
    });
  });

  describe('POST /api/auth', () => {
    it('identifiants inconnus → 401 avec le message attendu', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth')
        .send({ username: 'ghost', password: 'nope' })
        .expect(401);

      const body = response.body as { message: string };
      expect(body.message).toBe('Informations de connexion invalides');
    });

    it('corps invalide → 400', async () => {
      await request(app.getHttpServer()).post('/api/auth').send({}).expect(400);
    });
  });
});
