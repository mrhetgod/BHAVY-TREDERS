import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  NotificationChannel,
  NotificationEventType,
  NotificationStatus,
  Prisma,
} from '@prisma/client';
import { createTransport, Transporter } from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';

type DeliveryResult = {
  sent: boolean;
  messageId?: string;
  error?: string;
  manualActionUrl?: string;
};

type AdminPayload = Record<string, unknown>;

const ADMIN_OUTBOUND_EVENT_TYPES = new Set<NotificationEventType>([
  NotificationEventType.CONTACT,
  NotificationEventType.SUPPORT,
  NotificationEventType.RFQ,
  NotificationEventType.BULK_ORDER,
  NotificationEventType.ORDER,
  NotificationEventType.NOTIFY_ME,
]);

@Injectable()
export class NotificationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationService.name);
  private readonly transporter?: Transporter;
  private retryTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const smtpHost = this.config.get<string>('SMTP_HOST')?.trim();
    if (smtpHost) {
      const user = this.config.get<string>('SMTP_USER')?.trim();
      this.transporter = createTransport({
        host: smtpHost,
        port: this.config.get<number>('SMTP_PORT') ?? 587,
        secure: this.config.get<boolean>('SMTP_SECURE') ?? false,
        auth: user
          ? {
              user,
              pass: this.config.get<string>('SMTP_PASSWORD') ?? '',
            }
          : undefined,
      });
    }
  }

  onModuleInit() {
    const retryInterval =
      this.config.get<number>('NOTIFICATION_RETRY_INTERVAL_MS') ?? 300000;
    this.retryTimer = setInterval(() => {
      void this.retryPending().catch(() => {
        this.logger.warn('Scheduled notification retry could not complete.');
      });
    }, retryInterval);
    this.retryTimer.unref();
  }

  onModuleDestroy() {
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
    }
  }

  async notifyAdmin(
    eventType: NotificationEventType,
    entityType: string,
    entityId: string,
    payload: AdminPayload,
    userId?: string,
  ) {
    await this.queueAdmin(
      this.prisma,
      eventType,
      entityType,
      entityId,
      payload,
      userId,
    );
    if (!this.isAdminOutboundEnabled(eventType)) {
      return [];
    }
    return this.dispatchForEntity(entityType, entityId);
  }

  async queueAdmin(
    writer: Pick<PrismaService, 'notificationLog'> | Prisma.TransactionClient,
    eventType: NotificationEventType,
    entityType: string,
    entityId: string,
    payload: AdminPayload,
    userId?: string,
  ) {
    if (!this.isAdminOutboundEnabled(eventType)) {
      return;
    }

    await writer.notificationLog.createMany({
      data: this.buildOutboxEntries(
        eventType,
        entityType,
        entityId,
        payload,
        userId,
      ),
    });
  }

  buildOutboxEntries(
    eventType: NotificationEventType,
    entityType: string,
    entityId: string,
    payload: AdminPayload,
    userId?: string,
  ): Prisma.NotificationLogCreateManyInput[] {
    const jsonPayload = payload as Prisma.InputJsonValue;
    return [
      {
        eventType,
        entityType,
        entityId,
        userId,
        channel: NotificationChannel.EMAIL,
        recipient:
          this.config.get<string>('ADMIN_NOTIFICATION_EMAIL')?.trim() ??
          'not-configured',
        payload: jsonPayload,
      },
      {
        eventType,
        entityType,
        entityId,
        userId,
        channel: NotificationChannel.WHATSAPP,
        recipient:
          this.config.get<string>('ADMIN_WHATSAPP_NUMBER')?.trim() ??
          'not-configured',
        payload: jsonPayload,
      },
    ];
  }

  async dispatchForEntity(entityType: string, entityId: string) {
    if (!this.isBusinessOutboundEnabled()) {
      const existing = await this.prisma.notificationLog.findFirst({
        where: {
          entityType,
          entityId,
          eventType: { in: Array.from(ADMIN_OUTBOUND_EVENT_TYPES) },
        },
        select: { id: true },
      });
      if (existing) {
        return [];
      }
    }

    const logs = await this.prisma.notificationLog.findMany({
      where: {
        entityType,
        entityId,
        status: { in: [NotificationStatus.PENDING, NotificationStatus.FAILED] },
      },
      orderBy: { createdAt: 'asc' },
    });

    return Promise.all(logs.map((log) => this.dispatch(log.id)));
  }

  async retryPending() {
    const maximumAttempts =
      this.config.get<number>('NOTIFICATION_MAX_ATTEMPTS') ?? 3;
    const logs = await this.prisma.notificationLog.findMany({
      where: {
        status: { in: [NotificationStatus.PENDING, NotificationStatus.FAILED] },
        attempts: { lt: maximumAttempts },
        createdAt: { lte: new Date(Date.now() - 60000) },
        eventType: this.isBusinessOutboundEnabled()
          ? undefined
          : { notIn: Array.from(ADMIN_OUTBOUND_EVENT_TYPES) },
      },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });
    await Promise.allSettled(logs.map((log) => this.dispatch(log.id)));
    return logs.length;
  }

  async dispatch(logId: string) {
    const log = await this.prisma.notificationLog.findUnique({
      where: { id: logId },
    });
    if (!log) {
      return null;
    }
    if (!this.isAdminOutboundEnabled(log.eventType)) {
      return this.prisma.notificationLog.update({
        where: { id: log.id },
        data: {
          status: NotificationStatus.MANUAL_REQUIRED,
          attempts: { increment: 1 },
          attemptedAt: new Date(),
          errorMessage:
            'Admin email and WhatsApp delivery is disabled. Request is available in the admin dashboard.',
        },
      });
    }

    const payload = log.payload as AdminPayload;
    const result =
      log.channel === NotificationChannel.EMAIL
        ? await this.deliverEmail(
            log.recipient,
            this.formatEmail(log.eventType, payload).subject,
            this.formatEmail(log.eventType, payload).text,
          )
        : await this.deliverWhatsApp(
            this.formatAdminMessage(log.eventType, payload),
          );

    const status = result.sent
      ? NotificationStatus.SENT
      : result.manualActionUrl
        ? NotificationStatus.MANUAL_REQUIRED
        : NotificationStatus.FAILED;

    return this.prisma.notificationLog.update({
      where: { id: log.id },
      data: {
        status,
        attempts: { increment: 1 },
        attemptedAt: new Date(),
        sentAt: result.sent ? new Date() : undefined,
        providerMessageId: result.messageId,
        manualActionUrl: result.manualActionUrl,
        errorMessage: result.error?.slice(0, 240),
      },
    });
  }

  private isBusinessOutboundEnabled() {
    const enabled = this.config.get<boolean | string>(
      'ADMIN_OUTBOUND_NOTIFICATIONS_ENABLED',
    );
    return enabled === true || enabled === 'true';
  }

  private isAdminOutboundEnabled(eventType: NotificationEventType) {
    return (
      !ADMIN_OUTBOUND_EVENT_TYPES.has(eventType) ||
      this.isBusinessOutboundEnabled()
    );
  }

  async sendOtpEmail(email: string, otp: string, expiresInMinutes: number) {
    this.ensureEmailDeliveryConfigured();
    const result = await this.deliverEmail(
      email,
      'Your Bhavy Traders verification code',
      `Your verification code is ${otp}. It expires in ${expiresInMinutes} minutes. Do not share this code with anyone.`,
    );

    if (!result.sent) {
      this.logger.warn(`OTP email delivery failed for ${maskEmail(email)}.`);
      throw new ServiceUnavailableException(
        'Email verification is configured but the verification email could not be delivered. Please try again shortly.',
      );
    }
  }

  ensureEmailDeliveryConfigured() {
    if (this.isEmailDeliveryConfigured()) {
      return;
    }

    throw new ServiceUnavailableException(
      'Email verification is not available right now. Please contact Bhavy Traders to create your account.',
    );
  }

  private isEmailDeliveryConfigured() {
    const fromEmail =
      this.config.get<string>('EMAIL_FROM')?.trim() ??
      this.config.get<string>('MAIL_FROM')?.trim();
    const brevoConfigured =
      this.config.get<string>('EMAIL_PROVIDER') === 'brevo' &&
      Boolean(this.config.get<string>('BREVO_API_KEY')?.trim());
    return Boolean(fromEmail && (brevoConfigured || this.transporter));
  }

  private async deliverEmail(
    recipient: string,
    subject: string,
    text: string,
  ): Promise<DeliveryResult> {
    const fromEmail =
      this.config.get<string>('EMAIL_FROM')?.trim() ??
      this.config.get<string>('MAIL_FROM')?.trim();
    if (!recipient || recipient === 'not-configured' || !fromEmail) {
      return { sent: false, error: 'Email delivery is not configured.' };
    }

    try {
      if (
        this.config.get<string>('EMAIL_PROVIDER') === 'brevo' &&
        this.config.get<string>('BREVO_API_KEY')
      ) {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            'api-key': this.config.get<string>('BREVO_API_KEY') ?? '',
          },
          body: JSON.stringify({
            sender: {
              email: fromEmail,
              name:
                this.config.get<string>('EMAIL_FROM_NAME') ?? 'Bhavy Traders',
            },
            to: [{ email: recipient }],
            subject,
            textContent: text,
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) {
          return {
            sent: false,
            error: `Email provider rejected request (${response.status}).`,
          };
        }
        const responseBody = parseProviderResponse(await response.text());
        return {
          sent: true,
          messageId: getStringValue(responseBody, 'messageId'),
        };
      }

      if (this.transporter) {
        const message = (await this.transporter.sendMail({
          from: fromEmail,
          to: recipient,
          subject,
          text,
        })) as unknown;
        return { sent: true, messageId: getStringValue(message, 'messageId') };
      }

      return { sent: false, error: 'Email delivery is not configured.' };
    } catch {
      return { sent: false, error: 'Email provider could not be reached.' };
    }
  }

  private async deliverWhatsApp(text: string): Promise<DeliveryResult> {
    const token = this.config.get<string>('WHATSAPP_ACCESS_TOKEN')?.trim();
    const phoneNumberId = this.config
      .get<string>('WHATSAPP_PHONE_NUMBER_ID')
      ?.trim();
    const recipient = this.config.get<string>('ADMIN_WHATSAPP_NUMBER')?.trim();
    const manualActionUrl = recipient
      ? `https://wa.me/${recipient.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
      : undefined;

    if (!token || !phoneNumberId || !recipient) {
      return {
        sent: false,
        manualActionUrl,
        error: 'Automatic WhatsApp delivery is not configured.',
      };
    }

    try {
      const version =
        this.config.get<string>('WHATSAPP_GRAPH_API_VERSION') ?? 'v23.0';
      const template = this.config
        .get<string>('WHATSAPP_ADMIN_TEMPLATE_NAME')
        ?.trim();
      const body = template
        ? {
            messaging_product: 'whatsapp',
            to: recipient,
            type: 'template',
            template: {
              name: template,
              language: { code: 'en' },
              components: [
                {
                  type: 'body',
                  parameters: [{ type: 'text', text: text.slice(0, 1024) }],
                },
              ],
            },
          }
        : {
            messaging_product: 'whatsapp',
            to: recipient,
            type: 'text',
            text: { preview_url: false, body: text.slice(0, 4000) },
          };
      const response = await fetch(
        `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            authorization: `Bearer ${token}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(10000),
        },
      );
      if (!response.ok) {
        return {
          sent: false,
          manualActionUrl,
          error: `WhatsApp provider rejected request (${response.status}).`,
        };
      }
      const result = parseProviderResponse(await response.text());
      return { sent: true, messageId: getWhatsAppMessageId(result) };
    } catch {
      return {
        sent: false,
        manualActionUrl,
        error: 'WhatsApp provider could not be reached.',
      };
    }
  }

  private formatAdminMessage(
    eventType: NotificationEventType,
    payload: AdminPayload,
  ) {
    const lines = [
      `New ${readableEvent(eventType)} Request`,
      `Name: ${displayValue(payload.name ?? payload.customerName)}`,
      `User ID: ${displayValue(payload.userId, 'Guest')}`,
      `Email: ${displayValue(payload.email)}`,
      `Mobile: ${displayValue(payload.mobile ?? payload.phone)}`,
      `Company: ${displayValue(payload.companyName)}`,
      `GST: ${displayValue(payload.gstNumber)}`,
      `Address: ${displayAddress(payload.address ?? payload.deliveryLocation)}`,
      payload.billingAddress
        ? `Billing Address: ${displayAddress(payload.billingAddress)}`
        : null,
      payload.shippingAddress
        ? `Shipping Address: ${displayAddress(payload.shippingAddress)}`
        : null,
      payload.selectedMobile
        ? `Selected Mobile: ${displayValue(payload.selectedMobile)}`
        : null,
      payload.product ? `Product: ${displayValue(payload.product)}` : null,
      Array.isArray(payload.products)
        ? `Products: ${formatProducts(payload.products)}`
        : null,
      payload.quantity ? `Quantity: ${displayValue(payload.quantity)}` : null,
      payload.total ? `Total: ${displayValue(payload.total)}` : null,
      payload.paymentMethod
        ? `Payment: ${displayValue(payload.paymentMethod)}`
        : null,
      `Message: ${displayValue(payload.message ?? payload.notes)}`,
      `Date/Time: ${displayValue(payload.createdAt, new Date().toISOString())}`,
      `Website: ${this.config.get<string>('NEXT_PUBLIC_APP_URL') ?? '-'}`,
      `Admin: ${this.config.get<string>('ADMIN_PANEL_URL') ?? '-'}`,
    ];
    return lines.filter(Boolean).join('\n');
  }

  private formatEmail(eventType: NotificationEventType, payload: AdminPayload) {
    if (eventType === NotificationEventType.RESTOCK) {
      const product = displayValue(payload.product, 'Requested product');
      const productUrl = displayValue(payload.productUrl);
      return {
        subject: `${product} is back in stock`,
        text: `${product} is available again. You can view the product and place an order at ${productUrl}.`,
      };
    }
    return {
      subject: `New ${readableEvent(eventType)} Request - ${displayValue(payload.name ?? payload.mobile ?? payload.phone, 'Website')}`,
      text: this.formatAdminMessage(eventType, payload),
    };
  }
}

function readableEvent(eventType: NotificationEventType) {
  return eventType.replaceAll('_', ' ');
}

function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  return `${local.slice(0, 2)}***@${domain ?? ''}`;
}

function displayValue(value: unknown, fallback = '-') {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : fallback;
}

function displayAddress(value: unknown) {
  if (typeof value === 'string') {
    return value || '-';
  }
  if (!value || typeof value !== 'object') {
    return '-';
  }
  const address = value as Record<string, unknown>;
  return (
    [
      address.label,
      address.contactName,
      address.addressLine1,
      address.addressLine2,
      address.landmark,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ]
      .filter((part) => typeof part === 'string' && part.length > 0)
      .join(', ') || '-'
  );
}

function formatProducts(value: unknown[]) {
  return value
    .map((entry) => {
      if (!entry || typeof entry !== 'object') {
        return displayValue(entry);
      }
      const product = entry as Record<string, unknown>;
      const sku = product.sku ? ` (${displayValue(product.sku)})` : '';
      const size = product.size ? `, ${displayValue(product.size)}` : '';
      return `${displayValue(product.name)}${sku} x ${displayValue(product.quantity)}${size}`;
    })
    .join('; ');
}

function parseProviderResponse(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return {};
  }
}

function getStringValue(value: unknown, key: string) {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  const candidate = (value as Record<string, unknown>)[key];
  return typeof candidate === 'string' ? candidate : undefined;
}

function getWhatsAppMessageId(value: unknown) {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  const messages = (value as Record<string, unknown>).messages;
  if (!Array.isArray(messages)) {
    return undefined;
  }
  return getStringValue(messages[0], 'id');
}
