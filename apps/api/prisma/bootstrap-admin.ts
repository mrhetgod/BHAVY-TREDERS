import { hash } from 'bcrypt';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

const adminRoles = new Set<Role>([Role.ADMIN, Role.SUPER_ADMIN]);

function requireValue(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required for administrator bootstrap.`);
  }

  return value;
}

function assertStrongPassword(password: string) {
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  if (password.length < 12 || !hasLower || !hasUpper || !hasNumber || !hasSymbol) {
    throw new Error(
      'ADMIN_BOOTSTRAP_PASSWORD must be at least 12 characters and include upper, lower, number, and symbol characters.',
    );
  }
}

async function main() {
  const email = requireValue('ADMIN_BOOTSTRAP_EMAIL').toLowerCase();
  const password = requireValue('ADMIN_BOOTSTRAP_PASSWORD');
  const fullName =
    process.env.ADMIN_BOOTSTRAP_NAME?.trim() || 'Production Administrator';
  const phone = process.env.ADMIN_BOOTSTRAP_PHONE?.trim();
  const roleValue = (process.env.ADMIN_BOOTSTRAP_ROLE?.trim() ||
    Role.SUPER_ADMIN) as Role;
  const rotateExistingPassword =
    process.env.ADMIN_BOOTSTRAP_ROTATE_PASSWORD?.trim().toLowerCase() ===
    'true';

  if (!adminRoles.has(roleValue)) {
    throw new Error('ADMIN_BOOTSTRAP_ROLE must be ADMIN or SUPER_ADMIN.');
  }

  assertStrongPassword(password);

  const existing = await prisma.user.findUnique({ where: { email } });
  const passwordHash = await hash(password, 12);

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        fullName,
        phone: phone ?? existing.phone,
        role: roleValue,
        isActive: true,
        emailVerifiedAt: existing.emailVerifiedAt ?? new Date(),
        passwordHash: rotateExistingPassword ? passwordHash : undefined,
      },
    });
    console.log(
      rotateExistingPassword
        ? `Updated administrator ${email} and rotated its password.`
        : `Updated administrator ${email}. Existing password was left unchanged; set ADMIN_BOOTSTRAP_ROTATE_PASSWORD=true to rotate it.`,
    );
    return;
  }

  await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName,
      phone,
      role: roleValue,
      isActive: true,
      emailVerifiedAt: new Date(),
      companyName: 'Bhavy Traders',
    },
  });
  console.log(`Created ${roleValue} administrator ${email}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
