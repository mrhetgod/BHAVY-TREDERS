import {
  Body,
  Controller,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import {
  ForgotPasswordDto,
  PasskeyResetRequestDto,
} from './dto/password-recovery.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import {
  ResendEmailOtpDto,
  VerifyEmailOtpDto,
} from './dto/verify-email-otp.dto';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { PublicFormProtectionService } from '../common/security/public-form-protection.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly formProtection: PublicFormProtectionService,
  ) {}

  @Post('login')
  @Throttle({ default: { ttl: 60000, limit: 6 } })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(dto, requestMeta(request));
    setAuthCookies(response, result.accessToken, result.refreshToken);
    return toPublicAuthResponse(result);
  }

  @Post('register')
  @Throttle({ default: { ttl: 60000, limit: 4 } })
  async register(@Body() dto: RegisterDto, @Req() request: Request) {
    await this.formProtection.verify(
      dto.turnstileToken,
      request.ip,
      'register',
    );
    return this.authService.register(dto, requestMeta(request));
  }

  @Post('verify-email-otp')
  @Throttle({ default: { ttl: 60000, limit: 8 } })
  async verifyEmailOtp(
    @Body() dto: VerifyEmailOtpDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.verifyEmailOtp(
      dto,
      requestMeta(request),
    );
    setAuthCookies(response, result.accessToken, result.refreshToken);
    return toPublicAuthResponse(result);
  }

  @Post('forgot-password')
  @Throttle({ default: { ttl: 60000, limit: 4 } })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @Req() request: Request,
  ) {
    await this.formProtection.verify(
      dto.turnstileToken,
      request.ip,
      'forgot-password',
    );
    return this.authService.forgotPassword(dto, requestMeta(request));
  }

  @Post('passkey-reset-request')
  @Throttle({ default: { ttl: 60000, limit: 3 } })
  async requestPasskeyReset(
    @Body() dto: PasskeyResetRequestDto,
    @Req() request: Request,
  ) {
    await this.formProtection.verify(
      dto.turnstileToken,
      request.ip,
      'passkey-reset-request',
    );
    return this.authService.requestPasskeyReset(dto, requestMeta(request));
  }

  @Post('resend-email-otp')
  @Throttle({ default: { ttl: 60000, limit: 4 } })
  resendEmailOtp(@Body() dto: ResendEmailOtpDto) {
    return this.authService.resendEmailOtp(dto);
  }

  @Post('refresh')
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  @UseGuards(MutationOriginGuard)
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshToken =
      dto.refreshToken ?? getCookie(request, 'bhavy_refresh_token');
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    const result = await this.authService.refresh({ refreshToken });
    setAuthCookies(response, result.accessToken, result.refreshToken);
    return toPublicAuthResponse(result);
  }

  @Post('logout')
  @UseGuards(MutationOriginGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(getCookie(request, 'bhavy_refresh_token'));
    clearAuthCookies(response);
    return { ok: true };
  }
}

function setAuthCookies(
  response: Response,
  accessToken: string,
  refreshToken: string,
) {
  response.cookie('bhavy_access_token', accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookies(),
    path: '/',
    maxAge: durationToMs(process.env.JWT_ACCESS_TTL, 15 * 60 * 1000),
  });
  response.cookie('bhavy_refresh_token', refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookies(),
    path: '/',
    maxAge: durationToMs(process.env.JWT_REFRESH_TTL, 7 * 24 * 60 * 60 * 1000),
  });
}

function clearAuthCookies(response: Response) {
  response.clearCookie('bhavy_access_token', {
    sameSite: 'lax',
    secure: shouldUseSecureCookies(),
    path: '/',
  });
  response.clearCookie('bhavy_refresh_token', {
    sameSite: 'lax',
    secure: shouldUseSecureCookies(),
    path: '/',
  });
}

function toPublicAuthResponse(
  result: Awaited<ReturnType<AuthService['login']>>,
) {
  return {
    user: result.user,
    passkey: result.passkey,
    showPasskeyOnce: result.showPasskeyOnce,
    passkeySetupRequired: result.passkeySetupRequired,
  };
}

function getCookie(request: Request, name: string) {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) {
    return undefined;
  }

  const cookies = Object.fromEntries(
    cookieHeader.split(';').map((cookie) => {
      const [key, ...valueParts] = cookie.trim().split('=');
      return [key, decodeURIComponent(valueParts.join('='))];
    }),
  );

  return cookies[name];
}

function shouldUseSecureCookies() {
  const configured = process.env.AUTH_COOKIE_SECURE?.trim().toLowerCase();
  if (configured) {
    return ['1', 'true', 'yes', 'on'].includes(configured);
  }

  return process.env.NODE_ENV === 'production';
}

function durationToMs(value: string | undefined, fallbackMs: number) {
  if (!value) {
    return fallbackMs;
  }

  const match = value.trim().match(/^(\d+)\s*([smhd])?$/i);
  if (!match) {
    return fallbackMs;
  }

  const amount = Number(match[1]);
  const unit = match[2]?.toLowerCase() ?? 's';
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return amount * multipliers[unit];
}

function requestMeta(request: Request) {
  return {
    ipAddress: request.ip,
    userAgent: request.headers['user-agent'],
  };
}
