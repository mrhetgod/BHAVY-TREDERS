import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InvoiceType,
  NotificationEventType,
  OrderStatus,
  PaymentStatus,
  Prisma,
  QuoteStatus,
  StockStatus,
} from '@prisma/client';
import { AppRole } from '../common/enums/role.enum';
import { resolveCatalogPrice } from '../common/catalog-pricing';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { NotificationService } from '../notifications/notification.service';

function roundCurrency(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toInvoiceMoney(value: number) {
  return new Prisma.Decimal(roundCurrency(value));
}

function getFinancialYear(date: Date) {
  const year = date.getFullYear();
  const startsThisYear = date.getMonth() >= 3;
  const start = startsThisYear ? year : year - 1;
  const end = String((start + 1) % 100).padStart(2, '0');
  return `${start}-${end}`;
}

const sellerDetails = {
  name: 'BHAVY TRADERS',
  addressLines: ['MOTA HARIPURA', 'TA:- VIRAMGAM', 'DIST:- AHMEDABAD.'],
  phones: ['8401667272', '9624913457'],
  msmeNumber: 'UDYAM-GJ-01-0165559',
  udyam: 'UDYAM-GJ-01-0165559 (Small)',
  gstin: '24BLNPP3727L1ZM',
  stateName: 'Gujarat',
  stateCode: '24',
  email: 'bhavytraders2015@gmail.com',
  pan: 'BLNPP3727L',
};

const bankDetails = {
  accountHolderName: 'BHAVY TRADERS',
  bankName: 'HDFC BANK',
  accountNumber: '50200007530020',
  branchIfsc: 'MAKARBA BRANCH & HDFC0003920',
};

type InvoiceAddress = {
  companyName?: string | null;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  gstNumber?: string | null;
  panNumber?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  stateCode?: string | null;
};

type NormalizedLineItem = {
  productId: string | null;
  variantId: string | null;
  variantLabel: string | null;
  fragrance: string | null;
  size: string | null;
  packLabel: string | null;
  productImage: string | null;
  sku: string | null;
  description: string;
  hsnCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  gstRate: number;
  discountPercent: number;
  taxableValue: number;
  gstAmount: number;
  totalAmount: number;
};

type OrderLineItemInput = CreateOrderDto['lineItems'][number];

function asOptionalString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0
    ? value
    : undefined;
}

function quoteLineItemsToOrderInput(
  value: Prisma.JsonValue | null,
): OrderLineItemInput[] {
  if (!Array.isArray(value)) {
    throw new BadRequestException(
      'This quotation does not contain checkout line items.',
    );
  }

  return value.map((lineItem) => {
    if (
      typeof lineItem !== 'object' ||
      lineItem === null ||
      Array.isArray(lineItem)
    ) {
      throw new BadRequestException('Quotation line item data is invalid.');
    }

    const record = lineItem as Record<string, unknown>;
    const description = asOptionalString(record.description);
    if (!description) {
      throw new BadRequestException(
        'Quotation line item description is invalid.',
      );
    }

    return {
      productId: asOptionalString(record.productId),
      variantId: asOptionalString(record.variantId),
      variantLabel: asOptionalString(record.variantLabel),
      fragrance: asOptionalString(record.fragrance),
      size: asOptionalString(record.size),
      packLabel: asOptionalString(record.packLabel),
      productImage: asOptionalString(record.productImage),
      sku: asOptionalString(record.sku),
      description,
      hsnCode: asOptionalString(record.hsnCode),
      unit: asOptionalString(record.unit),
      quantity: Number(record.quantity),
      unitPrice: Number(record.unitPrice),
      gstRate:
        record.gstRate === undefined || record.gstRate === null
          ? undefined
          : Number(record.gstRate),
      discountPercent:
        record.discountPercent === undefined || record.discountPercent === null
          ? undefined
          : Number(record.discountPercent),
    };
  });
}

function buildInvoiceAddress(
  dto: CreateOrderDto,
  user: {
    fullName?: string | null;
    email?: string | null;
    phone?: string | null;
    companyName?: string | null;
    gstNumber?: string | null;
    panNumber?: string | null;
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
  } | null,
  type: 'shipping' | 'billing',
  selectedAddress?: InvoiceAddress | null,
): InvoiceAddress {
  if (selectedAddress) {
    return {
      ...selectedAddress,
      email: dto.email ?? user?.email,
      panNumber: dto.panNumber ?? user?.panNumber,
      stateCode: '24',
    };
  }
  if (type === 'billing') {
    return {
      companyName:
        dto.billingCompanyName ?? dto.companyName ?? user?.companyName,
      contactName: dto.contactName ?? user?.fullName,
      phone: dto.phone ?? user?.phone,
      email: dto.email ?? user?.email,
      gstNumber: dto.gstNumber ?? user?.gstNumber,
      panNumber: dto.panNumber ?? user?.panNumber,
      addressLine1:
        dto.billingAddressLine1 ?? dto.addressLine1 ?? user?.addressLine1,
      addressLine2:
        dto.billingAddressLine2 ?? dto.addressLine2 ?? user?.addressLine2,
      city: dto.billingCity ?? dto.city ?? user?.city,
      state: dto.billingState ?? dto.state ?? user?.state,
      postalCode: dto.billingPostalCode ?? dto.postalCode ?? user?.postalCode,
      stateCode: '24',
    };
  }

  return {
    companyName: dto.companyName ?? user?.companyName,
    contactName: dto.contactName ?? user?.fullName,
    phone: dto.phone ?? user?.phone,
    email: dto.email ?? user?.email,
    gstNumber: dto.gstNumber ?? user?.gstNumber,
    panNumber: dto.panNumber ?? user?.panNumber,
    addressLine1: dto.addressLine1 ?? user?.addressLine1,
    addressLine2: dto.addressLine2 ?? user?.addressLine2,
    city: dto.city ?? user?.city,
    state: dto.state ?? user?.state,
    postalCode: dto.postalCode ?? user?.postalCode,
    stateCode: '24',
  };
}

function normalizeTrustedLineItems(
  lineItems: OrderLineItemInput[],
): NormalizedLineItem[] {
  return lineItems.map((item) => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const gstRate = Number(item.gstRate ?? 18);
    const discountPercent = Number(item.discountPercent ?? 0);

    if (!Number.isFinite(quantity) || quantity < 1) {
      throw new BadRequestException('Line item quantity must be at least 1.');
    }

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new BadRequestException(
        `${item.description} is RFQ based and cannot be checked out as a priced product.`,
      );
    }

    const gross = quantity * unitPrice;
    const taxableValue = roundCurrency(gross - gross * (discountPercent / 100));
    const gstAmount = roundCurrency(taxableValue * (gstRate / 100));

    return {
      productId: item.productId ?? null,
      variantId: item.variantId ?? null,
      variantLabel: item.variantLabel ?? null,
      fragrance: item.fragrance ?? null,
      size: item.size ?? null,
      packLabel: item.packLabel ?? null,
      productImage: item.productImage ?? null,
      sku: item.sku ?? null,
      description: item.description,
      hsnCode: item.hsnCode ?? '96039000',
      quantity,
      unit: item.unit ?? 'PCS',
      unitPrice,
      gstRate,
      discountPercent,
      taxableValue,
      gstAmount,
      totalAmount: roundCurrency(taxableValue + gstAmount),
    };
  });
}

function buildGstBreakdown(lineItems: NormalizedLineItem[]) {
  const taxableValue = roundCurrency(
    lineItems.reduce((sum, item) => sum + item.taxableValue, 0),
  );
  const gstAmount = roundCurrency(
    lineItems.reduce((sum, item) => sum + item.gstAmount, 0),
  );
  const cgstAmount = roundCurrency(gstAmount / 2);
  const sgstAmount = roundCurrency(gstAmount - cgstAmount);

  return {
    taxableValue,
    cgstRate: 9,
    cgstAmount,
    sgstRate: 9,
    sgstAmount,
    totalTaxAmount: gstAmount,
  };
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  async createOrder(
    actor: {
      userId: string;
      role: AppRole;
    } | null,
    dto: CreateOrderDto,
  ) {
    let lineItems = dto.lineItems;
    const user = actor
      ? await this.prisma.user.findUnique({
          where: { id: actor.userId },
        })
      : null;
    if (
      dto.paymentMethod &&
      !['COD', 'Cash on Delivery'].includes(dto.paymentMethod)
    ) {
      throw new BadRequestException(
        'Only Cash on Delivery is available until online payment verification is enabled.',
      );
    }
    if (actor && (!dto.billingAddressId || !dto.shippingAddressId)) {
      throw new BadRequestException(
        'Select saved billing and shipping addresses before checkout.',
      );
    }

    const [billingRecord, shippingRecord] = actor
      ? await Promise.all([
          dto.billingAddressId
            ? this.prisma.address.findFirst({
                where: { id: dto.billingAddressId, userId: actor.userId },
              })
            : null,
          dto.shippingAddressId
            ? this.prisma.address.findFirst({
                where: { id: dto.shippingAddressId, userId: actor.userId },
              })
            : null,
        ])
      : [null, null];
    if (actor && dto.billingAddressId && !billingRecord) {
      throw new BadRequestException('Selected billing address is invalid.');
    }
    if (actor && dto.shippingAddressId && !shippingRecord) {
      throw new BadRequestException('Selected shipping address is invalid.');
    }
    const trustedDto = actor
      ? {
          ...dto,
          contactName: user?.fullName ?? undefined,
          phone: user?.phone ?? undefined,
          email: user?.email ?? undefined,
          companyName: user?.companyName ?? dto.companyName,
          billingCompanyName:
            user?.companyName ?? dto.billingCompanyName ?? dto.companyName,
          gstNumber: user?.gstNumber ?? undefined,
          panNumber: user?.panNumber ?? undefined,
        }
      : dto;

    if (dto.quoteId) {
      if (!actor) {
        throw new BadRequestException(
          'Login is required to order from a quote.',
        );
      }
      const quote = await this.prisma.quote.findUnique({
        where: { id: dto.quoteId },
      });

      if (!quote) {
        throw new NotFoundException('Quote not found.');
      }
      if (
        quote.customerId !== actor.userId ||
        quote.status !== QuoteStatus.SENT
      ) {
        throw new BadRequestException(
          'This quotation is not available for checkout.',
        );
      }

      lineItems = quoteLineItemsToOrderInput(quote.lineItems);
    }

    const orderNumber = await this.generateOrderNumber();
    const invoiceIssuedAt = new Date();
    const invoiceNumber = await this.generateInvoiceNumber(invoiceIssuedAt);
    const financialYear = getFinancialYear(invoiceIssuedAt);
    const consigneeDetails = buildInvoiceAddress(
      trustedDto,
      user,
      'shipping',
      shippingRecord,
    );
    const buyerDetails = buildInvoiceAddress(
      trustedDto,
      user,
      'billing',
      billingRecord,
    );
    const dispatchDetails = {
      deliveryNote: orderNumber,
      referenceNumber: dto.buyerOrderNumber,
      buyerOrderNumber: dto.buyerOrderNumber,
      dispatchDocNumber: invoiceNumber,
      dispatchedThrough: dto.dispatchedThrough,
      destination: dto.destination ?? dto.city,
      termsOfDelivery: dto.notes,
      modeTermsOfPayment: 'As agreed',
    };
    const paymentMethod = dto.paymentMethod ?? 'COD';
    const paymentStatus = getInitialPaymentStatus(paymentMethod);

    const result = await this.prisma.$transaction(async (tx) => {
      const normalizedLineItems = dto.quoteId
        ? normalizeTrustedLineItems(lineItems)
        : await this.resolveCheckoutLineItems(tx, lineItems);
      const subtotal = roundCurrency(
        normalizedLineItems.reduce((sum, item) => sum + item.taxableValue, 0),
      );
      const gstAmount = roundCurrency(
        normalizedLineItems.reduce((sum, item) => sum + item.gstAmount, 0),
      );
      const totalBeforeRoundOff = roundCurrency(subtotal + gstAmount);
      const roundedTotal = Math.round(totalBeforeRoundOff);
      const roundOff = roundCurrency(roundedTotal - totalBeforeRoundOff);
      const totalAmount = roundCurrency(totalBeforeRoundOff + roundOff);
      const gstBreakdown = buildGstBreakdown(normalizedLineItems);

      await this.validateAndDeductStock(tx, normalizedLineItems, {
        actorId: actor?.userId,
        orderNumber,
      });

      if (dto.quoteId) {
        await tx.quote.update({
          where: { id: dto.quoteId },
          data: { status: QuoteStatus.APPROVED },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: actor?.userId,
          quoteId: dto.quoteId,
          billingAddressId: billingRecord?.id,
          shippingAddressId: shippingRecord?.id,
          paymentMethod,
          paymentStatus,
          subtotal: toInvoiceMoney(subtotal),
          gstAmount: toInvoiceMoney(gstAmount),
          totalAmount: toInvoiceMoney(totalAmount),
          lineItems: normalizedLineItems,
          billingAddress: buyerDetails,
          deliveryAddress: consigneeDetails,
          scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
          purchaseOrderUrl: dto.purchaseOrderUrl,
          notes: dto.notes,
          emailSnapshot: actor ? user?.email : dto.email,
          mobileSnapshot: consigneeDetails.phone,
        },
      });

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          invoiceType: InvoiceType.TAX,
          orderId: order.id,
          subtotal: toInvoiceMoney(subtotal),
          gstAmount: toInvoiceMoney(gstAmount),
          totalAmount: toInvoiceMoney(totalAmount),
          roundOff: toInvoiceMoney(roundOff),
          financialYear,
          invoiceMonth: invoiceIssuedAt.getMonth() + 1,
          invoiceYear: invoiceIssuedAt.getFullYear(),
          orderDate: order.createdAt,
          lineItems: normalizedLineItems,
          sellerDetails: sellerDetails,
          consigneeDetails: consigneeDetails,
          buyerDetails: buyerDetails,
          dispatchDetails: dispatchDetails,
          bankDetails: bankDetails,
          gstBreakdown: gstBreakdown,
        },
      });

      if (actor) {
        await tx.auditLog.create({
          data: {
            actorId: actor.userId,
            action: 'ORDER_CREATED',
            entityType: 'Order',
            entityId: order.id,
            payload: {
              orderNumber,
              invoiceNumber,
              lineItems: normalizedLineItems,
            },
          },
        });
      }

      await this.notifications.queueAdmin(
        tx,
        NotificationEventType.ORDER,
        'Order',
        order.id,
        {
          userId: actor?.userId,
          name: actor ? user?.fullName : dto.contactName,
          email: actor ? user?.email : dto.email,
          phone: actor ? user?.phone : dto.phone,
          companyName: actor ? user?.companyName : dto.companyName,
          gstNumber: actor ? user?.gstNumber : dto.gstNumber,
          address: formatAddress(consigneeDetails),
          billingAddress: formatAddress(buyerDetails),
          shippingAddress: formatAddress(consigneeDetails),
          selectedMobile: consigneeDetails.phone,
          products: normalizedLineItems.map((item) => ({
            name: item.description,
            sku: item.sku,
            quantity: item.quantity,
            size: item.size ?? item.variantLabel,
          })),
          total: Number(order.totalAmount),
          paymentMethod,
          message: dto.notes,
          createdAt: order.createdAt.toISOString(),
        },
        actor?.userId,
      );

      return {
        order,
        invoice,
      };
    });
    try {
      await this.notifications.dispatchForEntity('Order', result.order.id);
    } catch {
      // Successful orders are never invalidated by delivery-provider failures.
    }
    return result;
  }

  async getOrdersForUser(actor: { userId: string; role: AppRole }) {
    if (
      [AppRole.ADMIN, AppRole.SUPER_ADMIN, AppRole.SALES_EXECUTIVE].includes(
        actor.role,
      )
    ) {
      return this.prisma.order.findMany({
        include: {
          invoices: true,
          quote: true,
          user: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return this.prisma.order.findMany({
      where: { userId: actor.userId },
      include: {
        invoices: true,
        quote: true,
        user: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateOrderStatus(
    actor: { userId: string; role: AppRole },
    orderId: string,
    status: OrderStatus,
  ) {
    if (
      ![AppRole.ADMIN, AppRole.SUPER_ADMIN, AppRole.SALES_EXECUTIVE].includes(
        actor.role,
      )
    ) {
      throw new NotFoundException('Order not found.');
    }

    const order = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id: orderId } });
      if (!existing) {
        throw new NotFoundException('Order not found.');
      }
      if (
        status === OrderStatus.CANCELLED &&
        existing.status !== OrderStatus.CANCELLED &&
        !existing.stockRestoredAt
      ) {
        await this.restoreOrderStock(tx, existing);
      }
      return tx.order.update({
        where: { id: orderId },
        data: {
          status,
          stockRestoredAt:
            status === OrderStatus.CANCELLED && !existing.stockRestoredAt
              ? new Date()
              : undefined,
        },
        include: { invoices: true, user: true },
      });
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: 'ORDER_STATUS_UPDATED',
        entityType: 'Order',
        entityId: order.id,
        payload: { status },
      },
    });

    return order;
  }

  async updateOrderPaymentStatus(
    actor: { userId: string; role: AppRole },
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod?: string,
  ) {
    if (
      ![AppRole.ADMIN, AppRole.SUPER_ADMIN, AppRole.SALES_EXECUTIVE].includes(
        actor.role,
      )
    ) {
      throw new NotFoundException('Order not found.');
    }

    const order = await this.prisma.order.update({
      where: { id: orderId },
      data: { paymentStatus, paymentMethod },
      include: {
        invoices: true,
        user: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action: 'ORDER_PAYMENT_UPDATED',
        entityType: 'Order',
        entityId: order.id,
        payload: { paymentStatus, paymentMethod },
      },
    });

    return order;
  }

  private async resolveCheckoutLineItems(
    tx: Prisma.TransactionClient,
    lineItems: OrderLineItemInput[],
  ) {
    if (lineItems.length === 0) {
      throw new BadRequestException('Cart is empty.');
    }

    const resolvedItems: OrderLineItemInput[] = [];

    for (const item of lineItems) {
      if (!item.productId) {
        throw new BadRequestException(
          'Every checkout item must include a product reference.',
        );
      }

      const product = await tx.product.findFirst({
        where: {
          OR: [
            { id: item.productId },
            { slug: item.productId },
            { sku: item.productId },
          ],
          deletedAt: null,
          isActive: true,
        },
        include: { inventoryItems: true },
      });

      if (!product) {
        throw new NotFoundException(`Product not found: ${item.description}`);
      }

      const price = resolveCatalogPrice(product, item);

      resolvedItems.push({
        productId: product.id,
        variantId: price.variantId ?? undefined,
        variantLabel: price.variantLabel,
        fragrance: price.fragrance ?? undefined,
        size: price.size ?? undefined,
        packLabel: price.packLabel ?? undefined,
        productImage: price.productImage ?? undefined,
        sku: price.sku,
        description: product.name,
        hsnCode: item.hsnCode,
        quantity: item.quantity,
        unit: price.unit,
        unitPrice: price.unitPrice,
        gstRate: price.gstRate,
        discountPercent: 0,
      });
    }

    return normalizeTrustedLineItems(resolvedItems);
  }

  private async validateAndDeductStock(
    tx: Prisma.TransactionClient,
    lineItems: NormalizedLineItem[],
    context: { actorId?: string; orderNumber: string },
  ) {
    for (const item of lineItems) {
      if (!item.productId) {
        continue;
      }

      const product = await tx.product.findFirst({
        where: {
          OR: [
            { id: item.productId },
            { slug: item.productId },
            { sku: item.productId },
          ],
          deletedAt: null,
          isActive: true,
        },
        include: {
          inventoryItems: {
            include: {
              warehouse: true,
            },
            orderBy: { updatedAt: 'asc' },
          },
        },
      });

      if (!product) {
        throw new NotFoundException(`Product not found: ${item.description}`);
      }

      const beforeQty = product.inventoryItems.reduce(
        (sum, entry) => sum + Math.max(0, entry.onHand - entry.reserved),
        0,
      );

      if (beforeQty < item.quantity) {
        throw new BadRequestException(
          `${product.name} has only ${beforeQty} stock available.`,
        );
      }

      const afterQty = beforeQty - item.quantity;
      const reorderLevel = product.inventoryItems[0]?.reorderLevel ?? 0;
      const nextStatus =
        afterQty <= 0
          ? StockStatus.OUT_OF_STOCK
          : afterQty <= reorderLevel
            ? StockStatus.LOW_STOCK
            : StockStatus.IN_STOCK;
      let remainingQuantity = item.quantity;

      for (const inventory of product.inventoryItems) {
        if (remainingQuantity <= 0) {
          break;
        }

        const available = Math.max(0, inventory.onHand - inventory.reserved);
        const decrement = Math.min(available, remainingQuantity);

        if (decrement <= 0) {
          continue;
        }

        const updateResult = await tx.inventoryItem.updateMany({
          where: {
            id: inventory.id,
            onHand: {
              gte: decrement + inventory.reserved,
            },
          },
          data: { onHand: { decrement } },
        });

        if (updateResult.count !== 1) {
          throw new BadRequestException(
            `${product.name} stock changed while checking out. Please review your cart and try again.`,
          );
        }

        remainingQuantity -= decrement;
      }

      if (remainingQuantity > 0) {
        throw new BadRequestException(
          `${product.name} has only ${beforeQty} stock available.`,
        );
      }

      await tx.product.update({
        where: { id: product.id },
        data: { stockStatus: nextStatus },
      });
      await tx.inventoryHistory.create({
        data: {
          productId: product.id,
          warehouseId: product.inventoryItems[0]?.warehouseId,
          type: 'ORDER_DEDUCTION',
          quantity: item.quantity,
          beforeQty,
          afterQty,
          actorId: context.actorId,
          reference: context.orderNumber,
          reason: 'Normal checkout order',
        },
      });
    }
  }

  private async generateOrderNumber() {
    const year = new Date().getFullYear();
    const sequence = await this.prisma.documentSequence.upsert({
      where: { key: `ORDER-${year}` },
      create: { key: `ORDER-${year}`, value: 1 },
      update: { value: { increment: 1 } },
    });
    return `ORD-${year}-${String(sequence.value).padStart(5, '0')}`;
  }

  private async generateInvoiceNumber(date: Date) {
    const year = getFinancialYear(date);
    const sequence = await this.prisma.documentSequence.upsert({
      where: { key: `INVOICE-${year}` },
      create: { key: `INVOICE-${year}`, value: 1 },
      update: { value: { increment: 1 } },
    });
    return `${year}/SB${String(sequence.value).padStart(4, '0')}`;
  }

  private async restoreOrderStock(
    tx: Prisma.TransactionClient,
    order: { orderNumber: string; lineItems: Prisma.JsonValue | null },
  ) {
    const items = Array.isArray(order.lineItems)
      ? (order.lineItems as Array<{
          productId?: string | null;
          quantity?: number;
        }>)
      : [];
    for (const item of items) {
      if (!item.productId || !item.quantity) {
        continue;
      }
      const inventory = await tx.inventoryItem.findFirst({
        where: { productId: item.productId },
        orderBy: { updatedAt: 'asc' },
      });
      if (!inventory) {
        continue;
      }
      await tx.inventoryItem.update({
        where: { id: inventory.id },
        data: { onHand: { increment: item.quantity } },
      });
      await tx.inventoryHistory.create({
        data: {
          productId: item.productId,
          warehouseId: inventory.warehouseId,
          type: 'ORDER_CANCELLATION_RESTOCK',
          quantity: item.quantity,
          beforeQty: inventory.onHand,
          afterQty: inventory.onHand + item.quantity,
          reference: order.orderNumber,
          reason: 'Cancelled normal checkout order',
        },
      });
    }
  }
}

function formatAddress(address: InvoiceAddress) {
  return [
    address.addressLine1,
    address.addressLine2,
    address.city,
    address.state,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
}

function getInitialPaymentStatus(paymentMethod: string) {
  if (/cash|cod|delivery/i.test(paymentMethod)) {
    return PaymentStatus.PENDING;
  }

  return PaymentStatus.PENDING;
}
