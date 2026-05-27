import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { randomInt } from 'node:crypto';
import { Prisma, Role, User } from '@prisma/client';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import {
  ResendEmailOtpDto,
  VerifyEmailOtpDto,
} from './dto/verify-email-otp.dto';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly notifications: NotificationService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user || !(await compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive.');
    }

    if (!user.emailVerifiedAt) {
      throw new UnauthorizedException('Verify your email before logging in.');
    }

    return this.issueTokens(user);
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match.');
    }
    if (!dto.sameAsBilling && !dto.shippingAddress) {
      throw new BadRequestException('Shipping address is required.');
    }
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('A customer account already exists.');
    }

    const otp = generateOtp();
    const expiryMinutes =
      this.configService.get<number>('OTP_EXPIRY_MINUTES') ?? 10;
    const resendSeconds =
      this.configService.get<number>('OTP_RESEND_COOLDOWN_SECONDS') ?? 60;
    const {
      password,
      confirmPassword,
      turnstileToken,
      ...registrationPayload
    } = dto;
    void confirmPassword;
    void turnstileToken;
    await this.prisma.emailVerificationChallenge.upsert({
      where: { email },
      update: {
        passwordHash: await hash(password, 10),
        registrationPayload:
          registrationPayload as unknown as Prisma.InputJsonValue,
        otpHash: await hash(otp, 10),
        expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
        attempts: 0,
        resendCount: 0,
        resendAfter: new Date(Date.now() + resendSeconds * 1000),
        consumedAt: null,
      },
      create: {
        email,
        passwordHash: await hash(password, 10),
        registrationPayload:
          registrationPayload as unknown as Prisma.InputJsonValue,
        otpHash: await hash(otp, 10),
        expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
        resendAfter: new Date(Date.now() + resendSeconds * 1000),
      },
    });

    await this.notifications.sendOtpEmail(email, otp, expiryMinutes);
    return {
      verificationRequired: true,
      emailMasked: maskEmail(email),
      expiresInMinutes: expiryMinutes,
    };
  }

  async verifyEmailOtp(dto: VerifyEmailOtpDto) {
    const email = dto.email.toLowerCase();
    const challenge = await this.prisma.emailVerificationChallenge.findUnique({
      where: { email },
    });
    const maxAttempts = this.configService.get<number>('OTP_MAX_ATTEMPTS') ?? 5;

    if (!challenge || challenge.consumedAt) {
      throw new BadRequestException('No pending verification request found.');
    }
    if (challenge.expiresAt < new Date()) {
      throw new BadRequestException(
        'Verification code has expired. Please request a new code.',
      );
    }
    if (challenge.attempts >= maxAttempts) {
      throw new HttpException(
        'Too many incorrect attempts. Please request a new code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (!(await compare(dto.otp, challenge.otpHash))) {
      await this.prisma.emailVerificationChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Verification code is incorrect.');
    }

    const payload = challenge.registrationPayload as unknown as Omit<
      RegisterDto,
      'password' | 'confirmPassword'
    >;
    const shippingAddress = payload.sameAsBilling
      ? payload.billingAddress
      : payload.shippingAddress;
    if (!shippingAddress) {
      throw new BadRequestException('Shipping address is required.');
    }

    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash: challenge.passwordHash,
          fullName: payload.fullName,
          phone: payload.phone,
          companyName: payload.companyName,
          gstNumber: payload.gstNumber,
          panNumber: payload.panNumber,
          addressLine1: payload.billingAddress.addressLine1,
          addressLine2: payload.billingAddress.addressLine2,
          city: payload.billingAddress.city,
          state: payload.billingAddress.state,
          postalCode: payload.billingAddress.postalCode,
          billingAddress:
            payload.billingAddress as unknown as Prisma.InputJsonValue,
          shippingAddress: shippingAddress as unknown as Prisma.InputJsonValue,
          emailVerifiedAt: new Date(),
          role: Role.REGISTERED_CUSTOMER,
          addresses: {
            create: [
              {
                ...payload.billingAddress,
                type: 'BILLING',
                isDefaultBilling: true,
              },
              {
                ...shippingAddress,
                label: payload.sameAsBilling
                  ? 'Shipping'
                  : shippingAddress.label,
                type: 'SHIPPING',
                isDefaultShipping: true,
              },
            ],
          },
        },
      });
      await tx.emailVerificationChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() },
      });
      return createdUser;
    });

    return this.issueTokens(user);
  }

  async resendEmailOtp(dto: ResendEmailOtpDto) {
    const email = dto.email.toLowerCase();
    const challenge = await this.prisma.emailVerificationChallenge.findUnique({
      where: { email },
    });
    if (!challenge || challenge.consumedAt) {
      throw new BadRequestException('No pending verification request found.');
    }
    if (challenge.resendAfter > new Date()) {
      throw new HttpException(
        'Please wait before requesting another verification code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const maxResends = this.configService.get<number>('OTP_MAX_RESENDS') ?? 5;
    if (challenge.resendCount >= maxResends) {
      throw new HttpException(
        'Verification code resend limit reached. Please register again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const otp = generateOtp();
    const expiryMinutes =
      this.configService.get<number>('OTP_EXPIRY_MINUTES') ?? 10;
    const resendSeconds =
      this.configService.get<number>('OTP_RESEND_COOLDOWN_SECONDS') ?? 60;
    await this.prisma.emailVerificationChallenge.update({
      where: { id: challenge.id },
      data: {
        otpHash: await hash(otp, 10),
        expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
        resendAfter: new Date(Date.now() + resendSeconds * 1000),
        resendCount: { increment: 1 },
        attempts: 0,
      },
    });
    await this.notifications.sendOtpEmail(email, otp, expiryMinutes);
    return { verificationRequired: true, emailMasked: maskEmail(email) };
  }

  async refresh(dto: RefreshTokenDto) {
    if (!dto.refreshToken) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    let payload: {
      sub: string;
      email: string;
      role: string;
      name: string;
    };

    try {
      payload = await this.jwtService.verifyAsync(dto.refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user?.refreshTokenHash) {
      throw new UnauthorizedException('Refresh session not found.');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive.');
    }

    const isValidToken = await compare(dto.refreshToken, user.refreshTokenHash);

    if (!isValidToken) {
      throw new UnauthorizedException('Refresh token mismatch.');
    }

    return this.issueTokens(user);
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) {
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(
        refreshToken,
        {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        },
      );

      await this.prisma.user.updateMany({
        where: {
          id: payload.sub,
          refreshTokenHash: { not: null },
        },
        data: {
          refreshTokenHash: null,
        },
      });
    } catch {
      // Logout should always clear browser cookies even if the server session expired.
    }
  }

  private async issueTokens(user: User) {
    const basePayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.fullName,
    };

    const accessToken = await this.jwtService.signAsync(basePayload, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: (this.configService.get<string>('JWT_ACCESS_TTL') ??
        '15m') as never,
    });

    const refreshToken = await this.jwtService.signAsync(basePayload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: (this.configService.get<string>('JWT_REFRESH_TTL') ??
        '7d') as never,
    });

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        refreshTokenHash: await hash(refreshToken, 10),
      },
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
        companyName: user.companyName,
        gstNumber: user.gstNumber,
        panNumber: user.panNumber,
        addressLine1: user.addressLine1,
        addressLine2: user.addressLine2,
        city: user.city,
        state: user.state,
        postalCode: user.postalCode,
      },
      accessToken,
      refreshToken,
    };
  }
}

function generateOtp() {
  return String(randomInt(100000, 1000000));
}

function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 2)}***@${domain}`;
}
