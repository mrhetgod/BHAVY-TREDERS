import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class MutationOriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    if (
      process.env.NODE_ENV !== 'production' ||
      ['GET', 'HEAD', 'OPTIONS'].includes(request.method) ||
      request.headers.authorization ||
      !hasAuthCookie(request.headers.cookie)
    ) {
      return true;
    }

    const allowed = (
      this.config.get<string>('CORS_ORIGINS') ??
      this.config.get<string>('APP_ORIGIN') ??
      ''
    )
      .split(',')
      .map((value) => value.trim())
      .map((value) => toOrigin(value))
      .filter(Boolean);
    if (
      isAllowedOrigin(request.headers.origin, allowed) ||
      isAllowedOrigin(request.headers.referer, allowed)
    ) {
      return true;
    }

    throw new ForbiddenException('Request origin is not allowed.');
  }
}

function hasAuthCookie(cookieHeader?: string) {
  return (
    cookieHeader?.includes('bhavy_access_token=') ||
    cookieHeader?.includes('bhavy_refresh_token=') ||
    false
  );
}

function isAllowedOrigin(value: string | undefined, allowed: string[]) {
  if (!value) {
    return false;
  }

  const requestOrigin = toOrigin(value);
  return Boolean(requestOrigin && allowed.includes(requestOrigin));
}

function toOrigin(value: string) {
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
}
