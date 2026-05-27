import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class AdminIpGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const allowlist = (
      this.configService.get<string>('ADMIN_IP_ALLOWLIST') ?? ''
    )
      .split(',')
      .map((ip) => normalizeIp(ip))
      .filter(Boolean);

    if (allowlist.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const requestIp = normalizeIp(request.ip);

    if (allowlist.includes(requestIp)) {
      return true;
    }

    throw new ForbiddenException(
      'Admin access is not allowed from this IP address.',
    );
  }
}

function normalizeIp(value?: string | null) {
  if (!value) {
    return '';
  }

  return value
    .trim()
    .replace(/^::ffff:/, '')
    .toLowerCase();
}
