import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppRole } from '../../common/enums/role.enum';

type JwtPayload = {
  sub: string;
  email: string;
  role: AppRole;
  name: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (request: Request) => {
          const cookieHeader = request?.headers?.cookie;
          if (!cookieHeader) {
            return null;
          }

          const cookies = Object.fromEntries(
            cookieHeader.split(';').map((cookie) => {
              const [key, ...valueParts] = cookie.trim().split('=');
              return [key, decodeURIComponent(valueParts.join('='))];
            }),
          );

          return cookies.bhavy_access_token ?? null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET') as string,
    });
  }

  validate(payload: JwtPayload) {
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role,
      fullName: payload.name,
    };
  }
}
