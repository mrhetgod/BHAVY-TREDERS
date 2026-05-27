import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQuoteDto } from './dto/create-quote.dto';

function roundCurrency(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

@Injectable()
export class QuotesService {
  constructor(private readonly prisma: PrismaService) {}

  async createQuote(actorId: string, dto: CreateQuoteDto) {
    const subtotal = dto.lineItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    const gstAmount = roundCurrency(subtotal * 0.18);
    const quoteNumber = await this.generateNumber('QT');

    const quote = await this.prisma.quote.create({
      data: {
        quoteNumber,
        leadId: dto.leadId,
        customerId: dto.customerId,
        createdById: actorId,
        notes: dto.notes,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
        totalAmount: new Prisma.Decimal(roundCurrency(subtotal)),
        gstAmount: new Prisma.Decimal(gstAmount),
        lineItems: dto.lineItems as unknown as Prisma.InputJsonValue,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId,
        action: 'QUOTE_CREATED',
        entityType: 'Quote',
        entityId: quote.id,
        payload: dto as unknown as Prisma.InputJsonValue,
      },
    });

    return quote;
  }

  getQuotesForUser(userId: string) {
    return this.prisma.quote.findMany({
      where: {
        OR: [{ createdById: userId }, { customerId: userId }],
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async generateNumber(prefix: string) {
    const year = new Date().getFullYear();
    const sequence = await this.prisma.documentSequence.upsert({
      where: { key: `QUOTE-${year}` },
      create: { key: `QUOTE-${year}`, value: 1 },
      update: { value: { increment: 1 } },
    });
    return `${prefix}-${year}-${String(sequence.value).padStart(5, '0')}`;
  }
}
