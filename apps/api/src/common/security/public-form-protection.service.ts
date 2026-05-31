import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type TurnstileVerification = {
  success?: boolean;
  action?: string;
};

const SAFE_TURNSTILE_ERROR =
  'Security verification failed. Please refresh and try again.';

@Injectable()
export class PublicFormProtectionService {
  private readonly logger = new Logger(PublicFormProtectionService.name);

  constructor(private readonly configService: ConfigService) {}

  async verify(
    token: string | undefined,
    remoteIp: string | undefined,
    action: string,
  ) {
    const explicitlyRequired =
      this.configService.get<boolean>('PUBLIC_FORM_PROTECTION_REQUIRED') ??
      false;
    const isProduction =
      (this.configService.get<string>('NODE_ENV') ?? process.env.NODE_ENV) ===
      'production';
    const required = explicitlyRequired || isProduction;
    const secret =
      this.configService.get<string>('TURNSTILE_SECRET_KEY')?.trim() ?? '';

    if (!required && (!secret || !token)) {
      return;
    }

    if (!secret) {
      this.logger.error(
        'Turnstile verification failed or missing production configuration.',
      );
      throw new ServiceUnavailableException(SAFE_TURNSTILE_ERROR);
    }

    if (!token) {
      this.logger.warn('Turnstile verification failed: missing token.');
      throw new BadRequestException(SAFE_TURNSTILE_ERROR);
    }

    const form = new URLSearchParams({
      secret,
      response: token,
    });
    if (remoteIp) {
      form.set('remoteip', remoteIp);
    }

    try {
      const response = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form,
          signal: AbortSignal.timeout(5000),
        },
      );
      const result = (await response.json()) as TurnstileVerification;

      if (!response.ok || !result.success || result.action !== action) {
        this.logger.warn('Turnstile verification failed: invalid token.');
        throw new BadRequestException(SAFE_TURNSTILE_ERROR);
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.warn('Turnstile Siteverify request failed.');
      throw new ServiceUnavailableException(SAFE_TURNSTILE_ERROR);
    }
  }
}
