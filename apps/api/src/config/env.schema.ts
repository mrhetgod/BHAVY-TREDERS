import { z } from 'zod';

const booleanFlag = z.preprocess((value) => {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value === 1;
  }

  if (typeof value === 'string') {
    return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
  }

  return value;
}, z.boolean());

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().default(4000),
  APP_ORIGIN: z.string().default('http://localhost:3000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1).default('redis://localhost:6379'),
  JWT_ACCESS_SECRET: z.string().min(12),
  JWT_REFRESH_SECRET: z.string().min(12),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  AUTH_COOKIE_SECURE: booleanFlag.optional(),
  NEXT_PUBLIC_APP_URL: z.string().default('http://localhost:3000'),
  API_BODY_LIMIT: z.string().default('1mb'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(1),
  ENABLE_SWAGGER: booleanFlag.default(false),
  ENABLE_HSTS: booleanFlag.default(true),
  THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60000),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(100),
  ADMIN_IP_ALLOWLIST: z.string().default(''),
  ADMIN_PANEL_URL: z.string().optional(),
  PUBLIC_FORM_PROTECTION_REQUIRED: booleanFlag.default(false),
  TURNSTILE_SECRET_KEY: z.string().optional(),
  EMAIL_PROVIDER: z.enum(['brevo', 'smtp']).optional(),
  BREVO_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  EMAIL_FROM_NAME: z.string().default('Bhavy Traders'),
  ADMIN_NOTIFICATION_EMAIL: z.string().email().optional(),
  ADMIN_OUTBOUND_NOTIFICATIONS_ENABLED: booleanFlag.default(false),
  NOTIFICATION_RETRY_INTERVAL_MS: z.coerce
    .number()
    .int()
    .min(60000)
    .default(300000),
  NOTIFICATION_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(3),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: booleanFlag.default(false),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  OTP_EXPIRY_MINUTES: z.coerce.number().int().min(5).max(30).default(10),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().min(3).max(10).default(5),
  OTP_RESEND_COOLDOWN_SECONDS: z.coerce
    .number()
    .int()
    .min(30)
    .max(600)
    .default(60),
  OTP_MAX_RESENDS: z.coerce.number().int().min(1).max(10).default(5),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  ADMIN_WHATSAPP_NUMBER: z.string().optional(),
  WHATSAPP_GRAPH_API_VERSION: z.string().default('v23.0'),
  WHATSAPP_ADMIN_TEMPLATE_NAME: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;
