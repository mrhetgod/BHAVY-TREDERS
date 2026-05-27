import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationEventType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PublicBulkOrderDto } from './dto/bulk-order.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { NotifyRequestDto } from './dto/notify-request.dto';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  async getHealth() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      status: 'ok',
      service: 'bhavy-traders-api',
      timestamp: new Date().toISOString(),
      database: 'up',
    };
  }

  async getOverview() {
    const [categoryCount, productCount, leadCount, brandCount] =
      await Promise.all([
        this.prisma.category.count({
          where: { deletedAt: null, isActive: true },
        }),
        this.prisma.product.count({
          where: { deletedAt: null, isActive: true },
        }),
        this.prisma.lead.count(),
        this.prisma.brand.count({ where: { deletedAt: null, isActive: true } }),
      ]);

    return {
      categoryCount,
      productCount,
      leadCount,
      brandCount,
    };
  }

  getCategories() {
    return this.prisma.category.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  getBrands() {
    return this.prisma.brand.findMany({
      where: { deletedAt: null, isActive: true },
      include: {
        _count: {
          select: {
            products: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  getProducts(filters?: {
    category?: string;
    brand?: string;
    tag?: string;
    search?: string;
  }) {
    return this.prisma.product
      .findMany({
        where: {
          deletedAt: null,
          isActive: true,
          category: filters?.category
            ? {
                slug: filters.category,
              }
            : undefined,
          brand: filters?.brand
            ? {
                slug: filters.brand,
              }
            : undefined,
          tags: filters?.tag
            ? {
                array_contains: [filters.tag],
              }
            : undefined,
          OR: filters?.search
            ? [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { sku: { contains: filters.search, mode: 'insensitive' } },
                {
                  shortDescription: {
                    contains: filters.search,
                    mode: 'insensitive',
                  },
                },
                {
                  brand: {
                    name: { contains: filters.search, mode: 'insensitive' },
                  },
                },
                {
                  category: {
                    name: { contains: filters.search, mode: 'insensitive' },
                  },
                },
              ]
            : undefined,
        },
        include: {
          brand: true,
          category: true,
          primaryWarehouse: true,
          inventoryItems: true,
        },
        orderBy: { name: 'asc' },
      })
      .then((products) => products.map((product) => withPublicStock(product)));
  }

  async getProductBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, deletedAt: null, isActive: true },
      include: {
        brand: true,
        category: true,
        primaryWarehouse: true,
        inventoryItems: {
          include: {
            warehouse: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    return withPublicStock(product);
  }

  async getBrandBySlug(slug: string) {
    const brand = await this.prisma.brand.findFirst({
      where: { slug, deletedAt: null, isActive: true },
      include: {
        products: {
          where: { deletedAt: null, isActive: true },
          include: {
            brand: true,
            category: true,
            primaryWarehouse: true,
            inventoryItems: true,
          },
          orderBy: { name: 'asc' },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found.');
    }

    return {
      ...brand,
      products: brand.products.map((product) => withPublicStock(product)),
    };
  }

  async createLead(dto: CreateLeadDto, userId?: string) {
    const salesOwner = await this.prisma.user.findFirst({
      where: {
        role: {
          in: ['SALES_EXECUTIVE', 'ADMIN', 'SUPER_ADMIN'],
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const user = await this.getRequestUser(userId);
    const { turnstileToken, ...persistentLeadData } = dto;
    void turnstileToken;
    const trustedLeadData = user
      ? {
          ...persistentLeadData,
          name: user.fullName,
          companyName: user.companyName ?? persistentLeadData.companyName,
          email: user.email,
          phone: user.phone ?? persistentLeadData.phone,
          gstNumber: user.gstNumber ?? persistentLeadData.gstNumber,
        }
      : persistentLeadData;
    const eventType =
      dto.type === 'CONTACT'
        ? NotificationEventType.CONTACT
        : dto.type === 'SUPPORT'
          ? NotificationEventType.SUPPORT
          : NotificationEventType.RFQ;
    const lead = await this.prisma.$transaction(async (tx) => {
      const savedLead = await tx.lead.create({
        data: {
          ...trustedLeadData,
          type: dto.type,
          userId,
          billingAddressSnapshot: user?.billingAddress ?? undefined,
          shippingAddressSnapshot: user?.shippingAddress ?? undefined,
          assignedToId: salesOwner?.id,
        },
      });
      if (salesOwner) {
        await tx.auditLog.create({
          data: {
            actorId: salesOwner.id,
            action: 'LEAD_CREATED',
            entityType: 'Lead',
            entityId: savedLead.id,
            payload: trustedLeadData,
          },
        });
      }
      await this.notifications.queueAdmin(
        tx,
        eventType,
        'Lead',
        savedLead.id,
        {
          userId,
          name: trustedLeadData.name,
          email: trustedLeadData.email,
          phone: trustedLeadData.phone,
          companyName: trustedLeadData.companyName,
          gstNumber: trustedLeadData.gstNumber,
          message: trustedLeadData.message,
          address: trustedLeadData.city,
          billingAddress: user?.billingAddress,
          shippingAddress: user?.shippingAddress,
          createdAt: savedLead.createdAt.toISOString(),
        },
        userId,
      );
      return savedLead;
    });
    await this.safeDispatch('Lead', lead.id);

    return {
      id: lead.id,
      status: lead.status,
      assignedToId: lead.assignedToId,
    };
  }

  async createBulkOrder(dto: PublicBulkOrderDto, userId?: string) {
    const product = await this.findProductForPublicAction(dto.productId);
    const user = await this.getRequestUser(userId);
    if (!product.isBulkEligible) {
      throw new BadRequestException(
        'Bulk order is not available for this product.',
      );
    }

    const stock = product.inventoryItems.reduce(
      (sum, item) => sum + Math.max(0, item.onHand - item.reserved),
      0,
    );

    const order = await this.prisma.$transaction(async (tx) => {
      const savedOrder = await tx.bulkOrder.create({
        data: {
          productId: product.id,
          requestedQuantity: dto.requestedQuantity,
          customerName: user?.fullName ?? dto.customerName,
          phone: user?.phone ?? dto.phone,
          email: user?.email ?? dto.email,
          companyName: user?.companyName ?? dto.companyName,
          deliveryLocation: dto.deliveryLocation,
          message: dto.message,
          preferredDeliveryTime: dto.preferredDeliveryTime,
          currentStock: stock,
          userId,
        },
      });
      await this.notifications.queueAdmin(
        tx,
        NotificationEventType.BULK_ORDER,
        'BulkOrder',
        savedOrder.id,
        {
          userId,
          name: user?.fullName ?? dto.customerName,
          email: user?.email ?? dto.email,
          phone: user?.phone ?? dto.phone,
          companyName: user?.companyName ?? dto.companyName,
          gstNumber: user?.gstNumber,
          billingAddress: user?.billingAddress,
          shippingAddress: user?.shippingAddress,
          address: dto.deliveryLocation,
          product: product.name,
          quantity: dto.requestedQuantity,
          message: dto.message,
          createdAt: savedOrder.createdAt.toISOString(),
        },
        userId,
      );
      return savedOrder;
    });
    await this.safeDispatch('BulkOrder', order.id);
    return order;
  }

  async createNotifyRequest(dto: NotifyRequestDto, userId?: string) {
    const product = await this.findProductForPublicAction(dto.productId);
    const user = await this.getRequestUser(userId);
    const name = user?.fullName ?? dto.name;
    const email = user?.email ?? dto.email;
    const phone = user?.phone ?? dto.phone;
    const hasContact = Boolean(email?.trim() || phone?.trim());
    if (!hasContact) {
      throw new BadRequestException('Email or phone is required.');
    }

    const availableStock = product.inventoryItems.reduce(
      (sum, item) => sum + Math.max(0, item.onHand - item.reserved),
      0,
    );
    if (availableStock > 0) {
      throw new BadRequestException('Product is currently in stock.');
    }

    const duplicate = await this.findExistingNotifyRequest(product.id, {
      ...dto,
      email,
      phone,
    });

    if (duplicate) {
      return duplicate;
    }

    const request = await this.prisma.$transaction(async (tx) => {
      const savedRequest = await tx.notifyRequest.create({
        data: {
          productId: product.id,
          name,
          email,
          phone,
          message: dto.message,
          userId,
          contactKey: normalizeContactKey(email, phone, userId),
        },
      });
      await this.notifications.queueAdmin(
        tx,
        NotificationEventType.NOTIFY_ME,
        'NotifyRequest',
        savedRequest.id,
        {
          userId,
          name,
          email,
          phone,
          product: product.name,
          message: dto.message,
          billingAddress: user?.billingAddress,
          shippingAddress: user?.shippingAddress,
          createdAt: savedRequest.createdAt.toISOString(),
        },
        userId,
      );
      return savedRequest;
    });
    await this.safeDispatch('NotifyRequest', request.id);
    return request;
  }

  private findExistingNotifyRequest(productId: string, dto: NotifyRequestDto) {
    const contactFilters = [
      dto.email ? { email: dto.email } : null,
      dto.phone ? { phone: dto.phone } : null,
    ].filter(Boolean) as Array<{ email?: string; phone?: string }>;

    if (contactFilters.length === 0) {
      return null;
    }

    return this.prisma.notifyRequest.findFirst({
      where: {
        productId,
        OR: contactFilters,
      },
    });
  }

  private async findProductForPublicAction(productId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        OR: [{ id: productId }, { slug: productId }, { sku: productId }],
        deletedAt: null,
        isActive: true,
      },
      include: { inventoryItems: true },
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    return product;
  }

  private getRequestUser(userId?: string) {
    if (!userId) {
      return null;
    }
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        fullName: true,
        email: true,
        phone: true,
        companyName: true,
        gstNumber: true,
        billingAddress: true,
        shippingAddress: true,
      },
    });
  }

  private async safeDispatch(entityType: string, entityId: string) {
    try {
      await this.notifications.dispatchForEntity(entityType, entityId);
    } catch {
      // Requests must remain saved even if external delivery is unavailable.
    }
  }
}

function normalizeContactKey(email?: string, phone?: string, userId?: string) {
  return (
    userId ?? email?.trim().toLowerCase() ?? phone?.replace(/\D/g, '') ?? null
  );
}

function withPublicStock<
  T extends {
    inventoryItems?: Array<{
      onHand: number;
      reserved: number;
      reorderLevel: number;
    }>;
    priceMin?: Prisma.Decimal;
    priceMax?: Prisma.Decimal;
    sellingPrice?: Prisma.Decimal | null;
    mrp?: Prisma.Decimal | null;
  },
>(product: T) {
  const stock =
    product.inventoryItems?.reduce(
      (sum, item) => sum + Math.max(0, item.onHand - item.reserved),
      0,
    ) ?? 0;
  const reorderLevel = product.inventoryItems?.[0]?.reorderLevel ?? 0;
  const stockStatus =
    stock <= 0
      ? 'OUT_OF_STOCK'
      : stock <= reorderLevel
        ? 'LOW_STOCK'
        : undefined;

  return {
    ...product,
    currentStock: stock,
    availableStock: stock,
    stockStatus:
      stockStatus ?? (product as { stockStatus?: string }).stockStatus,
    mrp:
      product.mrp === null || product.mrp === undefined
        ? null
        : Number(product.mrp),
    sellingPrice:
      product.sellingPrice === null || product.sellingPrice === undefined
        ? null
        : Number(product.sellingPrice),
    priceMin:
      product.priceMin === undefined ? undefined : Number(product.priceMin),
    priceMax:
      product.priceMax === undefined ? undefined : Number(product.priceMax),
  };
}
