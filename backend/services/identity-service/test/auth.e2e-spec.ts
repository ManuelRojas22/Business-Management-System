import { HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { app } from './setup';
import { RegisterDto } from '../src/auth/dto/register.dto';
import { LoginDto } from '../src/auth/dto/login.dto';

describe('AuthController (e2e)', () => {
  const registerDto: RegisterDto = {
    email: 'test@example.com',
    password: 'password123',
    name: 'Test User',
  };

  const loginDto: LoginDto = {
    email: 'test@example.com',
    password: 'password123',
  };

  const registerTestUser = async () =>
    request(app.getHttpServer())
      .post('/api/auth/register')
      .send(registerDto)
      .expect(HttpStatus.CREATED);

  describe('/api/auth/register (POST)', () => {
    it('should register a new user', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(registerDto)
        .expect(HttpStatus.CREATED);

      expect(response.body).toMatchObject({
        user: {
          email: registerDto.email,
          name: registerDto.name,
          isActive: true,
        },
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
      });
      expect(response.body.user.id).toBeDefined();
    });

    it('should return 400 for invalid data', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'invalid', password: '123' })
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    });

    it('should return 409 for duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(registerDto)
        .expect(HttpStatus.CREATED);

      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ ...registerDto, name: 'Another User' })
        .expect(HttpStatus.CONFLICT);

      expect(response.body.statusCode).toBe(HttpStatus.CONFLICT);
      expect(response.body.message).toContain('already exists');
    });
  });

  describe('/api/auth/login (POST)', () => {
    beforeEach(async () => {
      await registerTestUser();
    });

    it('should login successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send(loginDto)
        .expect(HttpStatus.OK);

      expect(response.body).toMatchObject({
        user: {
          email: loginDto.email,
          name: registerDto.name,
        },
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
      });

      expect(response.headers['set-cookie']).toBeDefined();
    });

    it('should return 401 for invalid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return 401 for non-existent user', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'nonexistent@example.com', password: 'password123' })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/api/auth/refresh (POST)', () => {
    let refreshToken: string;

    beforeEach(async () => {
      await registerTestUser();
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send(loginDto)
        .expect(HttpStatus.OK);

      refreshToken = loginResponse.body.refreshToken;
    });

    it('should refresh access token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(HttpStatus.OK);

      expect(response.body).toMatchObject({
        user: {
          email: loginDto.email,
        },
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
      });

      expect(response.body.accessToken).toBeDefined();
      expect(response.body.refreshToken).not.toBe(refreshToken);
    });

    it('should return 401 for invalid refresh token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-token' })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return 401 for reused refresh token', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(HttpStatus.OK);

      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/api/auth/logout (POST)', () => {
    let refreshToken: string;
    let accessToken: string;

    beforeEach(async () => {
      await registerTestUser();
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send(loginDto)
        .expect(HttpStatus.OK);

      refreshToken = loginResponse.body.refreshToken;
      accessToken = loginResponse.body.accessToken;
    });

    it('should logout successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken })
        .expect(HttpStatus.OK);

      expect(response.body.message).toBe('Logged out successfully');
    });

    it('should invalidate refresh token after logout', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refreshToken })
        .expect(HttpStatus.OK);

      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });
  });

  describe('/api/auth/me (GET)', () => {
    let accessToken: string;

    beforeEach(async () => {
      await registerTestUser();
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send(loginDto)
        .expect(HttpStatus.OK);

      accessToken = loginResponse.body.accessToken;
    });

    it('should return current user profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toMatchObject({
        id: expect.any(String),
        email: loginDto.email,
        name: registerDto.name,
        isActive: true,
      });
    });

    it('should return 401 without token', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/auth/me')
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body.statusCode).toBe(HttpStatus.UNAUTHORIZED);
    });
  });
});
