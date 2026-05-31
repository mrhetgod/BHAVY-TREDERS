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
import {
  ForgotPasswordDto,
  PasskeyResetRequestDto,
} from './dto/password-recovery.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto, RegistrationAddressDto } from './dto/register.dto';
import {
  ResendEmailOtpDto,
  VerifyEmailOtpDto,
} from './dto/verify-email-otp.dto';
import {
  generatePasskey,
  hashPasskey,
  isStrongPassword,
  isValidIndianMobile,
  normalizeMobile,
  normalizePasskey,
  sanitizeAuthIdentifier,
  verifyPasskey,
} from './passkey.util';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationService } from '../notifications/notification.service';

type RequestMeta = {
  ipAddress?: string;
  userAgent?: string;
};

type IssueTokenOptions = {
  passkey?: string;
  showPasskeyOnce?: boolean;
  passkeySetupRequired?: boolean;
};

const CUSTOMER_RECOVERY_ROLES = new Set<Role>([
  Role.REGISTERED_CUSTOMER,
  Role.PERMANENT_CUSTOMER,
  Role.DEALER_DISTRIBUTOR,
]);
const LOGIN_LOCK_ATTEMPTS = 5;
const LOGIN_LOCK_MINUTES = 15;
const RECOVERY_LOCK_ATTEMPTS = 5;
const RECOVERY_LOCK_MINUTES = 30;
const INVALID_LOGIN_MESSAGE =
  'Invalid login details. Please check and try again.';
const LOCKED_MESSAGE =
  'Too many failed attempts. Please try again after some time.';
const INVALID_RECOVERY_MESSAGE =
  'Details could not be verified. Please check and try again.';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly notifications: NotificationService,
  ) {}

  async login(dto: LoginDto, meta: RequestMeta = {}) {
    const email = sanitizeAuthIdentifier(dto.email);
    const mobile = normalizeMobile(dto.mobile);
    const now = new Date();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      await this.createSecurityLog({
        eventType: 'LOGIN_FAILED',
        success: false,
        message: 'Login failed for an unknown or invalid account.',
        ...meta,
      });
      throw new UnauthorizedException(INVALID_LOGIN_MESSAGE);
    }

    if (user.loginLockedUntil && user.loginLockedUntil > now) {
      await this.createSecurityLog({
        userId: user.id,
        eventType: 'LOGIN_LOCKED',
        success: false,
        message: 'Login blocked by active cooldown.',
        ...meta,
      });
      throw new HttpException(LOCKED_MESSAGE, HttpStatus.TOO_MANY_REQUESTS);
    }

    const mobileMatches =
      user.phone &&
      normalizeMobile(user.phone) === mobile &&
      isValidIndianMobile(mobile);
    const canAttachLegacyMobile =
      !user.phone && !user.passkeyHash && isValidIndianMobile(mobile);
    const passwordMatches = await compare(dto.password, user.passwordHash);
    const passkeyMatches = user.passkeyHash
      ? Boolean(dto.passkey) &&
        (await verifyPasskey(dto.passkey ?? '', user.passkeyHash))
      : true;
    const accountAllowed =
      user.isActive && user.emailVerifiedAt && user.accountStatus === 'ACTIVE';

    if (
      !accountAllowed ||
      !passwordMatches ||
      (!mobileMatches && !canAttachLegacyMobile) ||
      !passkeyMatches
    ) {
      await this.recordFailedLogin(user, meta);
      throw new UnauthorizedException(INVALID_LOGIN_MESSAGE);
    }

    const firstPasskeySetup = !user.passkeyHash;
    const generatedPasskey = firstPasskeySetup ? generatePasskey() : undefined;
    const passkeyData = generatedPasskey
      ? {
          passkeyHash: await hashPasskey(generatedPasskey),
          passkeyCreatedAt: now,
          passkeyLastRotatedAt: now,
          passkeyMustRotate: false,
        }
      : {};

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        ...passkeyData,
        phone: user.phone ? undefined : mobile,
        failedLoginAttempts: 0,
        loginLockedUntil: null,
        lastLoginAt: now,
      },
    });

    await this.createSecurityLog({
      userId: user.id,
      eventType: 'LOGIN_SUCCESS',
      success: true,
      message: firstPasskeySetup
        ? 'Login successful and first passkey created.'
        : 'Login successful.',
      ...meta,
      metadata: firstPasskeySetup ? { passkeySetup: true } : undefined,
    });

    return this.issueTokens(
      {
        ...user,
        phone: user.phone ?? mobile,
        passkeyHash: user.passkeyHash ?? passkeyData.passkeyHash ?? null,
        passkeyCreatedAt: user.passkeyCreatedAt ?? now,
        passkeyLastRotatedAt: user.passkeyLastRotatedAt ?? now,
        passkeyMustRotate: false,
        failedLoginAttempts: 0,
        loginLockedUntil: null,
        lastLoginAt: now,
      },
      {
        passkey: generatedPasskey,
        showPasskeyOnce: Boolean(generatedPasskey),
        passkeySetupRequired: Boolean(generatedPasskey),
      },
    );
  }

  async register(dto: RegisterDto, meta: RequestMeta = {}) {
    const email = sanitizeAuthIdentifier(dto.email);
    const mobile = normalizeMobile(dto.phone);
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match.');
    }
    if (!isStrongPassword(dto.password)) {
      throw new BadRequestException(
        'Password must include uppercase, lowercase, number, and special character.',
      );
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

    const existingMobile = await this.prisma.user.findFirst({
      where: {
        OR: [
          { phone: mobile },
          { phone: dto.phone },
          { phone: `+91${mobile}` },
        ],
      },
      select: { id: true },
    });

    if (existingMobile) {
      throw new ConflictException('A customer account already exists.');
    }

    this.notifications.ensureEmailDeliveryConfigured();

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
    const normalizedPayload = {
      ...registrationPayload,
      email,
      phone: mobile,
      billingAddress: normalizeAddressPhone(
        registrationPayload.billingAddress,
        mobile,
      ),
      shippingAddress: registrationPayload.shippingAddress
        ? normalizeAddressPhone(registrationPayload.shippingAddress, mobile)
        : undefined,
    };
    await this.prisma.emailVerificationChallenge.upsert({
      where: { email },
      update: {
        passwordHash: await hash(password, 12),
        registrationPayload: normalizedPayload,
        otpHash: await hash(otp, 12),
        expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
        attempts: 0,
        resendCount: 0,
        resendAfter: new Date(Date.now() + resendSeconds * 1000),
        consumedAt: null,
      },
      create: {
        email,
        passwordHash: await hash(password, 12),
        registrationPayload: normalizedPayload,
        otpHash: await hash(otp, 12),
        expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
        resendAfter: new Date(Date.now() + resendSeconds * 1000),
      },
    });

    await this.notifications.sendOtpEmail(email, otp, expiryMinutes);
    await this.createSecurityLog({
      eventType: 'REGISTRATION_STARTED',
      success: true,
      message: 'Registration email verification challenge created.',
      ...meta,
    });
    return {
      verificationRequired: true,
      emailMasked: maskEmail(email),
      expiresInMinutes: expiryMinutes,
    };
  }

  async verifyEmailOtp(dto: VerifyEmailOtpDto, meta: RequestMeta = {}) {
    const email = sanitizeAuthIdentifier(dto.email);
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

    const passkey = generatePasskey();
    const now = new Date();
    const user = await this.prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new ConflictException('A customer account already exists.');
      }
      const createdUser = await tx.user.create({
        data: {
          email,
          passwordHash: challenge.passwordHash,
          fullName: payload.fullName,
          phone: normalizeMobile(payload.phone),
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
          emailVerifiedAt: now,
          role: Role.REGISTERED_CUSTOMER,
          passkeyHash: await hashPasskey(passkey),
          passkeyCreatedAt: now,
          passkeyLastRotatedAt: now,
          passkeyMustRotate: false,
          lastPasswordChangedAt: now,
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
        data: { consumedAt: now },
      });
      await tx.securityLog.create({
        data: {
          userId: createdUser.id,
          eventType: 'REGISTRATION_COMPLETED',
          success: true,
          message: 'Registration completed and passkey created.',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { passkeyShownOnce: true },
        },
      });
      return createdUser;
    });

    return this.issueTokens(user, { passkey, showPasskeyOnce: true });
  }

  async forgotPassword(dto: ForgotPasswordDto, meta: RequestMeta = {}) {
    const email = sanitizeAuthIdentifier(dto.email);
    const mobile = normalizeMobile(dto.mobile);

    if (dto.newPassword !== dto.confirmNewPassword) {
      throw new BadRequestException('Passwords do not match.');
    }
    if (!isStrongPassword(dto.newPassword)) {
      throw new BadRequestException(
        'Password must include uppercase, lowercase, number, and special character.',
      );
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    const now = new Date();

    if (!user) {
      await this.createSecurityLog({
        eventType: 'PASSWORD_RECOVERY_FAILED',
        success: false,
        message: 'Password recovery failed for an unknown or invalid account.',
        ...meta,
      });
      throw new BadRequestException(INVALID_RECOVERY_MESSAGE);
    }

    if (user.recoveryLockedUntil && user.recoveryLockedUntil > now) {
      await this.createSecurityLog({
        userId: user.id,
        eventType: 'PASSWORD_RECOVERY_LOCKED',
        success: false,
        message: 'Password recovery blocked by active cooldown.',
        ...meta,
      });
      throw new HttpException(LOCKED_MESSAGE, HttpStatus.TOO_MANY_REQUESTS);
    }

    const isAllowedUserRole = CUSTOMER_RECOVERY_ROLES.has(user.role);
    const mobileMatches = user.phone && normalizeMobile(user.phone) === mobile;
    const passkeyMatches = await verifyPasskey(dto.passkey, user.passkeyHash);
    const passwordReused = await compare(dto.newPassword, user.passwordHash);

    if (
      !isAllowedUserRole ||
      !user.isActive ||
      user.accountStatus !== 'ACTIVE' ||
      !mobileMatches ||
      !passkeyMatches ||
      passwordReused
    ) {
      await this.recordFailedRecovery(user, meta, {
        adminOrStaffBlocked: !isAllowedUserRole,
        passwordReused,
      });
      throw new BadRequestException(INVALID_RECOVERY_MESSAGE);
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hash(dto.newPassword, 12),
        refreshTokenHash: null,
        failedRecoveryAttempts: 0,
        recoveryLockedUntil: null,
        failedLoginAttempts: 0,
        loginLockedUntil: null,
        lastPasswordChangedAt: now,
      },
    });
    await this.createSecurityLog({
      userId: user.id,
      eventType: 'PASSWORD_RESET_SUCCESS',
      success: true,
      message: 'Password changed through passkey recovery.',
      ...meta,
    });

    return {
      success: true,
      message:
        'Password changed successfully. Please login with your new password and passkey.',
    };
  }

  async requestPasskeyReset(
    dto: PasskeyResetRequestDto,
    meta: RequestMeta = {},
  ) {
    const email = sanitizeAuthIdentifier(dto.email);
    const mobile = normalizeMobile(dto.mobile);
    const genericResponse = {
      success: true,
      message:
        'Passkey reset request submitted. Old passkey cannot be recovered.',
    };
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (
      !user ||
      !CUSTOMER_RECOVERY_ROLES.has(user.role) ||
      !user.phone ||
      normalizeMobile(user.phone) !== mobile
    ) {
      await this.createSecurityLog({
        eventType: 'PASSKEY_RESET_REQUEST_FAILED',
        success: false,
        message: 'Passkey reset request could not be matched to a user.',
        ...meta,
      });
      return genericResponse;
    }

    const existingPending = await this.prisma.passkeyResetRequest.findFirst({
      where: { userId: user.id, status: 'PENDING' },
      select: { id: true },
    });

    if (!existingPending) {
      await this.prisma.passkeyResetRequest.create({
        data: {
          userId: user.id,
          email,
          mobile,
          requesterIpAddress: meta.ipAddress,
          requesterUserAgent: meta.userAgent,
        },
      });
    }

    await this.createSecurityLog({
      userId: user.id,
      eventType: 'PASSKEY_RESET_REQUESTED',
      success: true,
      message: existingPending
        ? 'Passkey reset request already pending.'
        : 'Passkey reset request submitted.',
      ...meta,
      metadata: { existingPending: Boolean(existingPending) },
    });

    return genericResponse;
  }

  async resendEmailOtp(dto: ResendEmailOtpDto) {
    const email = sanitizeAuthIdentifier(dto.email);
    this.notifications.ensureEmailDeliveryConfigured();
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
        otpHash: await hash(otp, 12),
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

    if (!user.isActive || user.accountStatus !== 'ACTIVE') {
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

  private async issueTokens(user: User, options: IssueTokenOptions = {}) {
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
        refreshTokenHash: await hash(refreshToken, 12),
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
        lastLoginAt: user.lastLoginAt,
        lastPasswordChangedAt: user.lastPasswordChangedAt,
        accountStatus: user.accountStatus,
        passkey: {
          active: Boolean(user.passkeyHash),
          createdAt: user.passkeyCreatedAt,
          lastRotatedAt: user.passkeyLastRotatedAt,
          mustRotate: user.passkeyMustRotate,
        },
      },
      accessToken,
      refreshToken,
      ...options,
    };
  }

  private async recordFailedLogin(user: User, meta: RequestMeta) {
    const nextAttempts = (user.failedLoginAttempts ?? 0) + 1;
    const shouldLock = nextAttempts >= LOGIN_LOCK_ATTEMPTS;
    const lockedUntil = shouldLock
      ? new Date(Date.now() + LOGIN_LOCK_MINUTES * 60 * 1000)
      : undefined;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: { increment: 1 },
        loginLockedUntil: lockedUntil,
      },
    });
    await this.createSecurityLog({
      userId: user.id,
      eventType: shouldLock ? 'LOGIN_LOCKED' : 'LOGIN_FAILED',
      success: false,
      message: shouldLock
        ? 'Account login temporarily locked after repeated failures.'
        : 'Login failed.',
      ...meta,
      metadata: { attempts: nextAttempts },
    });
  }

  private async recordFailedRecovery(
    user: User,
    meta: RequestMeta,
    metadata?: Record<string, unknown>,
  ) {
    const nextAttempts = (user.failedRecoveryAttempts ?? 0) + 1;
    const shouldLock = nextAttempts >= RECOVERY_LOCK_ATTEMPTS;
    const lockedUntil = shouldLock
      ? new Date(Date.now() + RECOVERY_LOCK_MINUTES * 60 * 1000)
      : undefined;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        failedRecoveryAttempts: { increment: 1 },
        recoveryLockedUntil: lockedUntil,
      },
    });
    await this.createSecurityLog({
      userId: user.id,
      eventType: shouldLock
        ? 'PASSWORD_RECOVERY_LOCKED'
        : 'PASSWORD_RECOVERY_FAILED',
      success: false,
      message: shouldLock
        ? 'Password recovery temporarily locked after repeated failures.'
        : 'Password recovery failed.',
      ...meta,
      metadata: { attempts: nextAttempts, ...(metadata ?? {}) },
    });
  }

  private async createSecurityLog(data: {
    userId?: string;
    eventType: string;
    ipAddress?: string;
    userAgent?: string;
    success: boolean;
    message: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    const delegate = (
      this.prisma as unknown as {
        securityLog?: {
          create: (args: {
            data: Prisma.SecurityLogUncheckedCreateInput;
          }) => unknown;
        };
      }
    ).securityLog;
    if (!delegate) {
      return;
    }

    await delegate.create({
      data: {
        userId: data.userId,
        eventType: data.eventType,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        success: data.success,
        message: data.message,
        metadata: data.metadata,
      },
    });
  }
}

function generateOtp() {
  return String(randomInt(100000, 1000000));
}

function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 2)}***@${domain}`;
}

function normalizeAddressPhone(
  address: RegistrationAddressDto,
  fallbackMobile: string,
) {
  return {
    ...address,
    phone: normalizeMobile(address.phone) || fallbackMobile,
    gstNumber: address.gstNumber?.toUpperCase(),
  };
}

export {
  INVALID_LOGIN_MESSAGE,
  INVALID_RECOVERY_MESSAGE,
  LOCKED_MESSAGE,
  normalizePasskey,
};
