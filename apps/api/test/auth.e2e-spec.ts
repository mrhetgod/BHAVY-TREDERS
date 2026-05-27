import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { MutationOriginGuard } from '../src/common/guards/mutation-origin.guard';
import { PublicFormProtectionService } from '../src/common/security/public-form-protection.service';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  const authService = {
    login: jest.fn(),
    register: jest.fn(),
    refresh: jest.fn(),
    logout: jest.fn(),
  };
  const formProtection = {
    verify: jest.fn().mockResolvedValue(undefined),
  };

  beforeAll(async () => {
    process.env.AUTH_COOKIE_SECURE = 'false';
    process.env.JWT_ACCESS_TTL = '15m';
    process.env.JWT_REFRESH_TTL = '7d';

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
        {
          provide: PublicFormProtectionService,
          useValue: formProtection,
        },
        MutationOriginGuard,
        {
          provide: ConfigService,
          useValue: { get: jest.fn() },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    authService.login.mockResolvedValue(authPayload());
    authService.register.mockResolvedValue(authPayload());
    authService.refresh.mockResolvedValue(authPayload());
    authService.logout.mockResolvedValue(undefined);
  });

  afterAll(async () => {
    await app.close();
  });

  it('sets http-only auth cookies without exposing tokens in the login JSON body', async () => {
    const server = app.getHttpServer() as App;

    const response = await request(server)
      .post('/api/auth/login')
      .send({ email: 'admin@bhavytraders.in', password: 'Admin@123' })
      .expect(201);
    const body = response.body as {
      user: ReturnType<typeof authPayload>['user'];
      accessToken?: string;
      refreshToken?: string;
    };
    const setCookie = response.headers['set-cookie'] as string[] | undefined;

    expect(body).toEqual({ user: authPayload().user });
    expect(body.accessToken).toBeUndefined();
    expect(body.refreshToken).toBeUndefined();
    expect(setCookie?.join(';')).toContain('HttpOnly');
    expect(setCookie?.join(';')).not.toContain('Secure');
  });

  it('refreshes from the http-only cookie when no body token is supplied', async () => {
    const server = app.getHttpServer() as App;

    await request(server)
      .post('/api/auth/refresh')
      .set('Cookie', ['bhavy_refresh_token=refresh-cookie-token'])
      .send({})
      .expect(201);

    expect(authService.refresh).toHaveBeenCalledWith({
      refreshToken: 'refresh-cookie-token',
    });
  });

  it('invalidates the server refresh session on logout', async () => {
    const server = app.getHttpServer() as App;

    await request(server)
      .post('/api/auth/logout')
      .set('Cookie', ['bhavy_refresh_token=refresh-cookie-token'])
      .expect(201);

    expect(authService.logout).toHaveBeenCalledWith('refresh-cookie-token');
  });
});

function authPayload() {
  return {
    user: {
      id: 'user-1',
      email: 'admin@bhavytraders.in',
      role: 'ADMIN',
      fullName: 'Admin User',
    },
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
  };
}
