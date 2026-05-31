import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  LeadType,
  NotificationEventType,
  OrderStatus,
  Prisma,
} from '@prisma/client';
import {
  getAvailableStock,
  resolveCatalogPrice,
} from '../common/catalog-pricing';
import { PrismaService } from '../prisma/prisma.service';
import { AccountBulkOrderDto } from './dto/account-bulk-order.dto';
import { AccountInquiryDto } from './dto/account-inquiry.dto';
import { CartItemDto } from './dto/cart-item.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { AddressDefaultDto, AddressDto } from './dto/address.dto';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        fullName: true,
        phone: true,
        companyName: true,
        gstNumber: true,
        panNumber: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        billingAddress: true,
        shippingAddress: true,
        emailVerifiedAt: true,
        isActive: true,
        passkeyCreatedAt: true,
        passkeyLastRotatedAt: true,
        passkeyMustRotate: true,
        lastLoginAt: true,
        lastPasswordChangedAt: true,
        accountStatus: true,
        createdAt: true,
        addresses: {
          orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const [
      totalOrders,
      completedOrders,
      cancelledOrders,
      pendingOrders,
      latestOrder,
    ] = await Promise.all([
      this.prisma.order.count({ where: { userId } }),
      this.prisma.order.count({
        where: { userId, status: OrderStatus.DELIVERED },
      }),
      this.prisma.order.count({
        where: { userId, status: OrderStatus.CANCELLED },
      }),
      this.prisma.order.count({
        where: {
          userId,
          status: { notIn: [OrderStatus.DELIVERED, OrderStatus.CANCELLED] },
        },
      }),
      this.prisma.order.findFirst({
        where: { userId },
        select: { createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      ...user,
      passkey: {
        active: Boolean(user.passkeyCreatedAt),
        createdAt: user.passkeyCreatedAt,
        lastRotatedAt: user.passkeyLastRotatedAt,
        mustRotate: user.passkeyMustRotate,
      },
      orderSummary: {
        totalOrders,
        completedOrders,
        pendingOrders,
        cancelledOrders,
        lastOrderDate: latestOrder?.createdAt ?? null,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { phone: dto.phone },
      }),
      this.prisma.address.updateMany({
        where: {
          userId,
          OR: [{ isDefaultBilling: true }, { isDefaultShipping: true }],
        },
        data: { phone: dto.phone },
      }),
    ]);

    return this.getProfile(userId);
  }

  getAddresses(userId: string) {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefaultShipping: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async addAddress(userId: string, dto: AddressDto) {
    const address = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefaultBilling) {
        await tx.address.updateMany({
          where: { userId, isDefaultBilling: true },
          data: { isDefaultBilling: false },
        });
      }
      if (dto.isDefaultShipping) {
        await tx.address.updateMany({
          where: { userId, isDefaultShipping: true },
          data: { isDefaultShipping: false },
        });
      }
      return tx.address.create({ data: { ...dto, userId } });
    });
    await this.syncLegacyAddresses(userId);
    return address;
  }

  async updateAddress(userId: string, id: string, dto: AddressDto) {
    await this.assertOwnedAddress(userId, id);
    const address = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefaultBilling) {
        await tx.address.updateMany({
          where: { userId, id: { not: id }, isDefaultBilling: true },
          data: { isDefaultBilling: false },
        });
      }
      if (dto.isDefaultShipping) {
        await tx.address.updateMany({
          where: { userId, id: { not: id }, isDefaultShipping: true },
          data: { isDefaultShipping: false },
        });
      }
      return tx.address.update({ where: { id }, data: dto });
    });
    await this.syncLegacyAddresses(userId);
    return address;
  }

  async setDefaultAddress(userId: string, id: string, dto: AddressDefaultDto) {
    await this.assertOwnedAddress(userId, id);
    if (!dto.billing && !dto.shipping) {
      throw new BadRequestException('Select a default address type.');
    }
    await this.prisma.$transaction(async (tx) => {
      if (dto.billing) {
        await tx.address.updateMany({
          where: { userId, isDefaultBilling: true },
          data: { isDefaultBilling: false },
        });
      }
      if (dto.shipping) {
        await tx.address.updateMany({
          where: { userId, isDefaultShipping: true },
          data: { isDefaultShipping: false },
        });
      }
      await tx.address.update({
        where: { id },
        data: {
          isDefaultBilling: dto.billing ? true : undefined,
          isDefaultShipping: dto.shipping ? true : undefined,
        },
      });
    });
    await this.syncLegacyAddresses(userId);
    return this.getAddresses(userId);
  }

  async deleteAddress(userId: string, id: string) {
    const address = await this.assertOwnedAddress(userId, id);
    if (address.isDefaultBilling || address.isDefaultShipping) {
      throw new BadRequestException(
        'Choose a replacement default address before deleting this address.',
      );
    }
    const activeOrder = await this.prisma.order.findFirst({
      where: {
        userId,
        status: { notIn: [OrderStatus.DELIVERED, OrderStatus.CANCELLED] },
        OR: [{ billingAddressId: id }, { shippingAddressId: id }],
      },
    });
    if (activeOrder) {
      throw new BadRequestException(
        'This address is attached to an active order and cannot be removed.',
      );
    }
    await this.prisma.address.delete({ where: { id } });
    return this.getAddresses(userId);
  }

  getCart(userId: string) {
    return this.prisma.cartItem.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async addCartItem(userId: string, dto: CartItemDto) {
    const product = await this.prisma.product.findFirst({
      where: {
        OR: [
          { id: dto.productId ?? dto.productSlug },
          { slug: dto.productSlug },
          { sku: dto.sku ?? dto.productSlug },
        ],
        deletedAt: null,
        isActive: true,
      },
      include: {
        brand: true,
        category: true,
        inventoryItems: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    const price = resolveCatalogPrice(product, dto);
    const availableStock = getAvailableStock(product);
    const existing = await this.prisma.cartItem.findUnique({
      where: {
        userId_productSlug_variantLabel: {
          userId,
          productSlug: product.slug,
          variantLabel: price.variantLabel,
        },
      },
    });
    const nextQuantity = (existing?.quantity ?? 0) + dto.quantity;

    if (availableStock < nextQuantity) {
      throw new BadRequestException(
        `${product.name} has only ${availableStock} stock available.`,
      );
    }

    return this.prisma.cartItem.upsert({
      where: {
        userId_productSlug_variantLabel: {
          userId,
          productSlug: product.slug,
          variantLabel: price.variantLabel,
        },
      },
      update: {
        quantity: { increment: dto.quantity },
        productId: product.id,
        productName: product.name,
        productImage: price.productImage,
        brand: product.brand.name,
        brandSlug: product.brand.slug,
        categorySlug: product.category.slug,
        categoryName: product.category.name,
        variantId: price.variantId,
        packLabel: price.packLabel,
        size: price.size,
        fragrance: price.fragrance,
        sku: price.sku,
        unitPrice: new Prisma.Decimal(price.unitPrice),
        gstRate: price.gstRate,
      },
      create: {
        userId,
        productSlug: product.slug,
        productId: product.id,
        productName: product.name,
        productImage: price.productImage,
        brand: product.brand.name,
        brandSlug: product.brand.slug,
        categorySlug: product.category.slug,
        categoryName: product.category.name,
        variantId: price.variantId,
        variantLabel: price.variantLabel,
        packLabel: price.packLabel,
        size: price.size,
        fragrance: price.fragrance,
        sku: price.sku,
        quantity: dto.quantity,
        unitPrice: new Prisma.Decimal(price.unitPrice),
        gstRate: price.gstRate,
      },
    });
  }

  async removeCartItem(userId: string, id: string) {
    await this.prisma.cartItem.deleteMany({
      where: { id, userId },
    });

    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    await this.prisma.cartItem.deleteMany({ where: { userId } });
    return [];
  }

  getWishlist(userId: string) {
    return this.prisma.wishlistItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async toggleWishlistItem(userId: string, productSlug: string) {
    const existing = await this.prisma.wishlistItem.findUnique({
      where: {
        userId_productSlug: {
          userId,
          productSlug,
        },
      },
    });

    if (existing) {
      await this.prisma.wishlistItem.delete({ where: { id: existing.id } });
    } else {
      await this.prisma.wishlistItem.create({
        data: { userId, productSlug },
      });
    }

    return this.getWishlist(userId);
  }

  async getInquiries(userId: string, type?: LeadType) {
    const user = await this.getProfile(userId);
    return this.prisma.lead.findMany({
      where: {
        email: user.email,
        type,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addInquiry(userId: string, dto: AccountInquiryDto, type: LeadType) {
    const user = await this.getProfile(userId);
    const lead = await this.prisma.$transaction(async (tx) => {
      const savedLead = await tx.lead.create({
        data: {
          type,
          name: user.fullName,
          companyName: user.companyName ?? user.fullName,
          email: user.email,
          phone: user.phone ?? '',
          industry: 'Customer account',
          message: dto.message ?? dto.subject,
          quantityHint: dto.quantity,
          city: user.city,
          context: dto.subject,
          gstNumber: user.gstNumber,
          userId,
          sourcePage: 'Account inquiry',
        },
      });
      await this.notifications.queueAdmin(
        tx,
        NotificationEventType.RFQ,
        'Lead',
        savedLead.id,
        {
          userId,
          name: user.fullName,
          email: user.email,
          phone: user.phone,
          companyName: user.companyName,
          gstNumber: user.gstNumber,
          message: savedLead.message,
          billingAddress: user.billingAddress,
          shippingAddress: user.shippingAddress,
          createdAt: savedLead.createdAt.toISOString(),
        },
        userId,
      );
      return savedLead;
    });
    await this.safeDispatch('Lead', lead.id);
    return lead;
  }

  async getBulkOrders(userId: string) {
    return this.prisma.bulkOrder.findMany({
      where: { userId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            sku: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addBulkOrder(userId: string, dto: AccountBulkOrderDto) {
    const [user, product] = await Promise.all([
      this.getProfile(userId),
      this.prisma.product.findFirst({
        where: {
          OR: [
            { id: dto.productId },
            { slug: dto.productId },
            { sku: dto.productId },
          ],
          deletedAt: null,
          isActive: true,
        },
        include: { inventoryItems: true },
      }),
    ]);

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    if (!product.isBulkEligible) {
      throw new BadRequestException(
        'Bulk order is not available for this product.',
      );
    }

    const currentStock = getAvailableStock(product);

    const bulkOrder = await this.prisma.$transaction(async (tx) => {
      const savedOrder = await tx.bulkOrder.create({
        data: {
          productId: product.id,
          userId,
          customerName: user.fullName,
          phone: dto.phone || user.phone || '',
          email: user.email,
          companyName: user.companyName,
          deliveryLocation: dto.deliveryLocation,
          message: dto.message,
          preferredDeliveryTime: dto.preferredDeliveryTime,
          requestedQuantity: dto.requestedQuantity,
          currentStock,
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              sku: true,
            },
          },
        },
      });
      await this.notifications.queueAdmin(
        tx,
        NotificationEventType.BULK_ORDER,
        'BulkOrder',
        savedOrder.id,
        {
          userId,
          name: user.fullName,
          email: user.email,
          phone: savedOrder.phone,
          companyName: user.companyName,
          product: product.name,
          quantity: savedOrder.requestedQuantity,
          address: savedOrder.deliveryLocation,
          billingAddress: user.billingAddress,
          shippingAddress: user.shippingAddress,
          message: savedOrder.message,
          createdAt: savedOrder.createdAt.toISOString(),
        },
        userId,
      );
      return savedOrder;
    });
    await this.safeDispatch('BulkOrder', bulkOrder.id);
    return bulkOrder;
  }

  private async assertOwnedAddress(userId: string, id: string) {
    const address = await this.prisma.address.findFirst({
      where: { id, userId },
    });
    if (!address) {
      throw new NotFoundException('Address not found.');
    }
    return address;
  }

  private async syncLegacyAddresses(userId: string) {
    const [billing, shipping] = await Promise.all([
      this.prisma.address.findFirst({
        where: { userId, isDefaultBilling: true },
      }),
      this.prisma.address.findFirst({
        where: { userId, isDefaultShipping: true },
      }),
    ]);
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        billingAddress: billing
          ? (cleanJson(billing) as Prisma.InputJsonValue)
          : undefined,
        shippingAddress: shipping
          ? (cleanJson(shipping) as Prisma.InputJsonValue)
          : undefined,
        addressLine1: billing?.addressLine1,
        addressLine2: billing?.addressLine2,
        city: billing?.city,
        state: billing?.state,
        postalCode: billing?.postalCode,
      },
    });
  }

  private async safeDispatch(entityType: string, entityId: string) {
    try {
      await this.notifications.dispatchForEntity(entityType, entityId);
    } catch {
      // The saved customer request remains valid if a delivery provider is down.
    }
  }
}

function cleanJson<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  );
}
