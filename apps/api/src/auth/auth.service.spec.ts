import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { hash } from 'bcrypt';
import { Role } from '@prisma/client';
import { AuthService } from './auth.service';
import { hashPasskey } from './passkey.util';

type UserCreateCall = {
  data: {
    email: string;
    phone: string;
    emailVerifiedAt: Date;
    passwordHash: string;
    passkeyHash: string;
    addresses: { create: unknown[] };
    [key: string]: unknown;
  };
};

describe('AuthService', () => {
  const prisma = {
    $transaction: jest.fn(),
    user: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
    },
    emailVerificationChallenge: {
      upsert: jest.fn(),
    },
    securityLog: {
      create: jest.fn(),
    },
    passkeyResetRequest: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  const jwtService = {
    signAsync: jest.fn(),
    verifyAsync: jest.fn(),
  } as unknown as JwtService;

  const configService = {
    get: jest.fn((key: string) => {
      const values: Record<string, string> = {
        JWT_ACCESS_SECRET: 'access-secret-123',
        JWT_REFRESH_SECRET: 'refresh-secret-123',
        JWT_ACCESS_TTL: '15m',
        JWT_REFRESH_TTL: '7d',
      };

      return values[key];
    }),
  } as unknown as ConfigService;

  const service = new AuthService(prisma as never, jwtService, configService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(
      (callback: (tx: typeof prisma) => unknown): unknown => callback(prisma),
    );
  });

  it('issues access and refresh tokens for a valid passkey login', async () => {
    const passwordHash = await hash('Admin@123', 4);
    const passkeyHash = await hashPasskey('BT-9K7D-M4QP-Z8LA-R2XN');

    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'admin@bhavytraders.in',
      passwordHash,
      passkeyHash,
      passkeyCreatedAt: new Date('2026-01-01T00:00:00.000Z'),
      passkeyLastRotatedAt: new Date('2026-01-01T00:00:00.000Z'),
      passkeyMustRotate: false,
      failedLoginAttempts: 0,
      loginLockedUntil: null,
      lastLoginAt: null,
      lastPasswordChangedAt: null,
      accountStatus: 'ACTIVE',
      phone: '9999999999',
      fullName: 'Admin User',
      role: Role.ADMIN,
      companyName: 'Bhavy Traders',
      isActive: true,
      emailVerifiedAt: new Date(),
    });
    prisma.user.update.mockResolvedValue(undefined);
    prisma.securityLog.create.mockResolvedValue(undefined);
    (jwtService.signAsync as jest.Mock)
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const response: Awaited<ReturnType<AuthService['login']>> =
      await service.login({
        email: 'admin@bhavytraders.in',
        mobile: '9999999999',
        password: 'Admin@123',
        passkey: 'BT-9K7D-M4QP-Z8LA-R2XN',
      });

    expect(response.accessToken).toBe('access-token');
    expect(response.refreshToken).toBe('refresh-token');
    expect(response.user.role).toBe(Role.ADMIN);
    expect(response.user.passkey.active).toBe(true);
    expect(response.passkey).toBeUndefined();
    const securityLogCalls = prisma.securityLog.create.mock.calls as Array<
      [{ data: { eventType: string; success: boolean } }]
    >;
    expect(securityLogCalls[0]?.[0].data.eventType).toBe('LOGIN_SUCCESS');
    expect(securityLogCalls[0]?.[0].data.success).toBe(true);
    const updateCalls = prisma.user.update.mock.calls as Array<
      [
        {
          where: { id: string };
          data: { refreshTokenHash?: string };
        },
      ]
    >;
    const refreshUpdate = updateCalls.find(([call]) =>
      Boolean(call.data.refreshTokenHash),
    )?.[0];
    expect(refreshUpdate?.where.id).toBe('user-1');
    expect(typeof refreshUpdate?.data.refreshTokenHash).toBe('string');
  });

  it('rejects invalid credentials with a generic message', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'missing@bhavytraders.in',
        mobile: '9999999999',
        password: 'bad-password',
        passkey: 'BT-9K7D-M4QP-Z8LA-R2XN',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(
      service.login({
        email: 'missing@bhavytraders.in',
        mobile: '9999999999',
        password: 'bad-password',
        passkey: 'BT-9K7D-M4QP-Z8LA-R2XN',
      }),
    ).rejects.toThrow('Invalid login details');
  });

  it('uses a generic login failure for unverified accounts', async () => {
    const passwordHash = await hash('Password@123', 4);
    const passkeyHash = await hashPasskey('BT-9K7D-M4QP-Z8LA-R2XN');
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-pending',
      email: 'pending@example.com',
      passwordHash,
      passkeyHash,
      phone: '9999999999',
      fullName: 'Pending Customer',
      role: Role.REGISTERED_CUSTOMER,
      isActive: true,
      emailVerifiedAt: null,
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      loginLockedUntil: null,
    });
    prisma.user.update.mockResolvedValue(undefined);

    await expect(
      service.login({
        email: 'pending@example.com',
        mobile: '9999999999',
        password: 'Password@123',
        passkey: 'BT-9K7D-M4QP-Z8LA-R2XN',
      }),
    ).rejects.toThrow('Invalid login details');
  });

  it('creates a customer immediately and returns a one-time passkey', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.findFirst.mockResolvedValue(null);
    prisma.user.create.mockImplementation(({ data }: UserCreateCall) => ({
      id: 'buyer-1',
      refreshTokenHash: null,
      isActive: true,
      accountStatus: 'ACTIVE',
      ...data,
    }));
    prisma.user.update.mockResolvedValue(undefined);
    prisma.securityLog.create.mockResolvedValue(undefined);
    (jwtService.signAsync as jest.Mock)
      .mockResolvedValueOnce('access-token')
      .mockResolvedValueOnce('refresh-token');

    const response = await service.register({
      email: 'buyer@example.com',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      fullName: 'Buyer Account',
      phone: '9999999999',
      sameAsBilling: true,
      billingAddress: {
        label: 'Office',
        contactName: 'Buyer Account',
        phone: '9999999999',
        addressLine1: 'Office Road',
        city: 'Ahmedabad',
        state: 'Gujarat',
        postalCode: '380001',
        country: 'India',
      },
    });

    expect(response.accessToken).toBe('access-token');
    expect(response.refreshToken).toBe('refresh-token');
    expect(response.passkey).toMatch(
      /^BT-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/,
    );
    expect(response.showPasskeyOnce).toBe(true);
    expect(response.user.passkey.active).toBe(true);
    expect(prisma.emailVerificationChallenge.upsert).not.toHaveBeenCalled();
    const createCalls = prisma.user.create.mock.calls as Array<
      [UserCreateCall]
    >;
    const createdData = createCalls[0]?.[0].data;
    expect(createdData).toBeDefined();
    if (!createdData) {
      throw new Error('Expected user create data.');
    }
    expect(createdData.email).toBe('buyer@example.com');
    expect(createdData.phone).toBe('9999999999');
    expect(createdData.emailVerifiedAt).toBeInstanceOf(Date);
    expect(createdData.passwordHash).not.toBe('Password@123');
    expect(createdData.passkeyHash).not.toBe(response.passkey);
    expect(typeof createdData.passkeyHash).toBe('string');
    expect(createdData.addresses.create).toHaveLength(2);
    const securityLogCalls = prisma.securityLog.create.mock.calls as Array<
      [{ data: { eventType: string; metadata?: unknown } }]
    >;
    expect(securityLogCalls[0]?.[0].data.eventType).toBe(
      'REGISTRATION_COMPLETED',
    );
    expect(securityLogCalls[0]?.[0].data.metadata).toEqual({
      passkeyShownOnce: true,
    });
  });

  it('blocks duplicate registration before creating a customer', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing-user' });
    await expect(
      service.register({
        email: 'buyer@example.com',
        password: 'Password@123',
        confirmPassword: 'Password@123',
        fullName: 'Buyer Account',
        phone: '9999999999',
        sameAsBilling: true,
        billingAddress: {
          label: 'Office',
          contactName: 'Buyer Account',
          phone: '9999999999',
          addressLine1: 'Office Road',
          city: 'Ahmedabad',
          state: 'Gujarat',
          postalCode: '380001',
          country: 'India',
        },
      }),
    ).rejects.toThrow('A customer account already exists.');
    expect(prisma.emailVerificationChallenge.upsert).not.toHaveBeenCalled();
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('blocks admin password reset from the user forgot-password flow', async () => {
    const passwordHash = await hash('Admin@123', 4);
    const passkeyHash = await hashPasskey('BT-9K7D-M4QP-Z8LA-R2XN');
    prisma.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@bhavytraders.in',
      passwordHash,
      passkeyHash,
      phone: '9999999999',
      fullName: 'Admin User',
      role: Role.ADMIN,
      isActive: true,
      accountStatus: 'ACTIVE',
      failedRecoveryAttempts: 0,
      recoveryLockedUntil: null,
    });
    prisma.user.update.mockResolvedValue(undefined);

    await expect(
      service.forgotPassword({
        email: 'admin@bhavytraders.in',
        mobile: '9999999999',
        passkey: 'BT-9K7D-M4QP-Z8LA-R2XN',
        newPassword: 'NewAdmin@123',
        confirmNewPassword: 'NewAdmin@123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.forgotPassword({
        email: 'admin@bhavytraders.in',
        mobile: '9999999999',
        passkey: 'BT-9K7D-M4QP-Z8LA-R2XN',
        newPassword: 'NewAdmin@123',
        confirmNewPassword: 'NewAdmin@123',
      }),
    ).rejects.toThrow('Details could not be verified');
  });

  it('rejects refresh token mismatch', async () => {
    const refreshTokenHash = await hash('different-token', 4);

    (jwtService.verifyAsync as jest.Mock).mockResolvedValue({
      sub: 'user-1',
      email: 'admin@bhavytraders.in',
      role: Role.ADMIN,
      name: 'Admin User',
    });
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      refreshTokenHash,
      isActive: true,
      accountStatus: 'ACTIVE',
    });

    await expect(
      service.refresh({
        refreshToken: 'refresh-token',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects malformed refresh tokens without leaking server errors', async () => {
    (jwtService.verifyAsync as jest.Mock).mockRejectedValue(
      new Error('jwt malformed'),
    );

    await expect(
      service.refresh({
        refreshToken: 'not-a-valid-token',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
