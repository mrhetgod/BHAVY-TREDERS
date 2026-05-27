import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MutationOriginGuard } from './mutation-origin.guard';

describe('MutationOriginGuard', () => {
  const previousNodeEnv = process.env.NODE_ENV;
  let guard: MutationOriginGuard;

  beforeEach(() => {
    process.env.NODE_ENV = 'production';
    guard = new MutationOriginGuard({
      get: jest.fn((key: string) =>
        key === 'CORS_ORIGINS' ? 'https://store.netlify.app' : undefined,
      ),
    } as unknown as ConfigService);
  });

  afterEach(() => {
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  });

  it('allows non-cookie API clients', () => {
    expect(guard.canActivate(context({ method: 'POST' }))).toBe(true);
  });

  it('accepts an allowed origin for cookie-authenticated writes', () => {
    expect(
      guard.canActivate(
        context({
          method: 'POST',
          headers: {
            cookie: 'bhavy_access_token=token',
            origin: 'https://store.netlify.app',
          },
        }),
      ),
    ).toBe(true);
  });

  it('accepts an allowed referer when the origin header is absent', () => {
    expect(
      guard.canActivate(
        context({
          method: 'POST',
          headers: {
            cookie: 'bhavy_refresh_token=token',
            referer: 'https://store.netlify.app/account',
          },
        }),
      ),
    ).toBe(true);
  });

  it('rejects cross-site cookie-authenticated writes', () => {
    expect(() =>
      guard.canActivate(
        context({
          method: 'POST',
          headers: {
            cookie: 'bhavy_access_token=token; bhavy_refresh_token=refresh',
            origin: 'https://attacker.example',
          },
        }),
      ),
    ).toThrow(ForbiddenException);
  });
});

function context(request: {
  method: string;
  headers?: Record<string, string>;
}): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        method: request.method,
        headers: request.headers ?? {},
      }),
    }),
  } as unknown as ExecutionContext;
}
