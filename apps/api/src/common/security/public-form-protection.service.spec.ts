import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PublicFormProtectionService } from './public-form-protection.service';

describe('PublicFormProtectionService', () => {
  let values: Record<string, unknown>;
  let service: PublicFormProtectionService;

  beforeEach(() => {
    values = {};
    const config = {
      get: jest.fn((key: string) => values[key]),
    } as unknown as ConfigService;
    service = new PublicFormProtectionService(config);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not call Turnstile while public protection is disabled', async () => {
    const request = jest.spyOn(global, 'fetch');

    await service.verify(undefined, '127.0.0.1', 'register');

    expect(request).not.toHaveBeenCalled();
  });

  it('requires Turnstile in production even if the required flag is omitted', async () => {
    values.NODE_ENV = 'production';

    await expect(
      service.verify(undefined, '127.0.0.1', 'register'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('requires a token when protection is enabled', async () => {
    values.PUBLIC_FORM_PROTECTION_REQUIRED = true;
    values.TURNSTILE_SECRET_KEY = 'secret';

    await expect(
      service.verify(undefined, '127.0.0.1', 'register'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('uses the safe generic error for missing tokens', async () => {
    values.PUBLIC_FORM_PROTECTION_REQUIRED = true;
    values.TURNSTILE_SECRET_KEY = 'secret';

    await expect(
      service.verify(undefined, '127.0.0.1', 'register'),
    ).rejects.toThrow('Security verification failed');
  });

  it('accepts a successful token for the intended action', async () => {
    values.PUBLIC_FORM_PROTECTION_REQUIRED = true;
    values.TURNSTILE_SECRET_KEY = 'secret';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true, action: 'lead-contact' }),
    } as Response);

    await expect(
      service.verify('token', '127.0.0.1', 'lead-contact'),
    ).resolves.toBeUndefined();
  });

  it('rejects tokens issued for another action', async () => {
    values.PUBLIC_FORM_PROTECTION_REQUIRED = true;
    values.TURNSTILE_SECRET_KEY = 'secret';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ success: true, action: 'guest-checkout' }),
    } as Response);

    await expect(
      service.verify('token', '127.0.0.1', 'register'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('fails safely when required protection is not configured', async () => {
    values.PUBLIC_FORM_PROTECTION_REQUIRED = true;

    await expect(
      service.verify('token', '127.0.0.1', 'register'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
