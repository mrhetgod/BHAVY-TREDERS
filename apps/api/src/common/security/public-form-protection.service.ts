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

@Injectable()
export class PublicFormProtectionService {
  private readonly logger = new Logger(PublicFormProtectionService.name);

  constructor(private readonly configService: ConfigService) {}

  async verify(
    token: string | undefined,
    remoteIp: string | undefined,
    action: string,
  ) {
    const required =
      this.configService.get<boolean>('PUBLIC_FORM_PROTECTION_REQUIRED') ??
      false;
    const secret =
      this.configService.get<string>('TURNSTILE_SECRET_KEY')?.trim() ?? '';

    if (!required && (!secret || !token)) {
      return;
    }

    if (!secret) {
      throw new ServiceUnavailableException(
        'Security verification is temporarily unavailable.',
      );
    }

    if (!token) {
      throw new BadRequestException(
        'Complete the security verification and try again.',
      );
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
        throw new BadRequestException(
          'Security verification failed. Please try again.',
        );
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.warn('Turnstile Siteverify request failed.');
      throw new ServiceUnavailableException(
        'Security verification is temporarily unavailable.',
      );
    }
  }
}
