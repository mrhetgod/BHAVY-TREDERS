import { compare, hash } from 'bcrypt';
import { randomInt } from 'node:crypto';

const PASSKEY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PASSKEY_GROUPS = 4;
const PASSKEY_GROUP_LENGTH = 4;
const BCRYPT_ROUNDS = 12;

export function generatePasskey() {
  const groups = Array.from({ length: PASSKEY_GROUPS }, () =>
    Array.from(
      { length: PASSKEY_GROUP_LENGTH },
      () => PASSKEY_ALPHABET[randomInt(0, PASSKEY_ALPHABET.length)],
    ).join(''),
  );

  return `BT-${groups.join('-')}`;
}

export function normalizePasskey(passkey: string) {
  return passkey.trim().toUpperCase().replace(/\s+/g, '');
}

export async function hashPasskey(passkey: string) {
  return hash(normalizePasskey(passkey), BCRYPT_ROUNDS);
}

export async function verifyPasskey(
  inputPasskey: string,
  storedPasskeyHash: string | null | undefined,
) {
  if (!storedPasskeyHash) {
    return false;
  }

  return compare(normalizePasskey(inputPasskey), storedPasskeyHash);
}

export function normalizeMobile(value: string | null | undefined) {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91')
    ? digits.slice(2)
    : digits;
}

export function isValidIndianMobile(value: string | null | undefined) {
  return /^[6-9]\d{9}$/.test(normalizeMobile(value));
}

export function isStrongPassword(value: string) {
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9]/.test(value)
  );
}

export function sanitizeAuthIdentifier(value: string | null | undefined) {
  return (value ?? '').trim().toLowerCase();
}
