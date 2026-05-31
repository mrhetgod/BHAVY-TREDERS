import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  LeadType,
  NotificationStatus,
  OrderStatus,
  PasskeyResetStatus,
  PaymentStatus,
  Prisma,
  Role,
  StockStatus,
} from '@prisma/client';
import { generatePasskey, hashPasskey } from '../auth/passkey.util';
import { RestockNotificationService } from '../notifications/restock-notification.service';
import { NotificationService } from '../notifications/notification.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  BrandPayloadDto,
  CategoryPayloadDto,
  ProductPayloadDto,
  StockAdjustmentDto,
  SupplierPayloadDto,
  PasskeyResetReviewDto,
  UpdateBulkOrderStatusDto,
  UpdateOrderStatusPayloadDto,
  UpdateProductPayloadDto,
} from './dto/admin-catalog.dto';

type AdminActor = {
  userId: string;
};

const adminProductInclude = {
  brand: true,
  category: true,
  supplier: true,
  primaryWarehouse: true,
  inventoryItems: {
    include: {
      warehouse: true,
    },
  },
} satisfies Prisma.ProductInclude;

const CUSTOMER_RECOVERY_ROLES = new Set<Role>([
  Role.REGISTERED_CUSTOMER,
  Role.PERMANENT_CUSTOMER,
  Role.DEALER_DISTRIBUTOR,
]);

function labelToSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function asJson(value: unknown, fallback: unknown = []) {
  return (value ?? fallback) as Prisma.InputJsonValue;
}

function asStringList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map(String).filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  return [];
}

function currentStock(
  inventoryItems: Array<{ onHand: number; reserved?: number | null }>,
) {
  return inventoryItems.reduce(
    (sum, item) => sum + Math.max(0, item.onHand - (item.reserved ?? 0)),
    0,
  );
}

function getStockStatus(quantity: number, reorderLevel = 0) {
  if (quantity <= 0) {
    return StockStatus.OUT_OF_STOCK;
  }

  if (quantity <= reorderLevel) {
    return StockStatus.LOW_STOCK;
  }

  return StockStatus.IN_STOCK;
}

export function buildProductData(
  dto: Partial<ProductPayloadDto>,
  existing?: { priceMin: Prisma.Decimal; priceMax: Prisma.Decimal },
): Prisma.ProductUncheckedCreateInput | Prisma.ProductUncheckedUpdateInput {
  const data: Prisma.ProductUncheckedUpdateInput = {};
  const sellingPrice =
    dto.sellingPrice === undefined
      ? undefined
      : new Prisma.Decimal(dto.sellingPrice);
  const mrp = dto.mrp === undefined ? undefined : new Prisma.Decimal(dto.mrp);
  const isCreate = !existing;

  if (dto.name !== undefined) data.name = dto.name;
  if (dto.slug !== undefined) data.slug = labelToSlug(dto.slug);
  if (dto.sku !== undefined) data.sku = dto.sku;
  if (dto.brandId !== undefined) data.brandId = dto.brandId;
  if (dto.categoryId !== undefined) data.categoryId = dto.categoryId;
  if (dto.supplierId !== undefined) data.supplierId = dto.supplierId || null;
  if (dto.imagePath !== undefined) data.imagePath = dto.imagePath || null;
  if (dto.shortDescription !== undefined) {
    data.shortDescription = dto.shortDescription;
  }
  if (dto.overview !== undefined) data.overview = dto.overview;
  if (isCreate || dto.moq !== undefined) data.moq = dto.moq ?? 1;
  if (dto.unit !== undefined) data.unit = dto.unit;
  if (isCreate || dto.gstRate !== undefined) data.gstRate = dto.gstRate ?? 18;

  const shouldWritePriceFields =
    isCreate || sellingPrice !== undefined || mrp !== undefined;
  if (shouldWritePriceFields) {
    const priceMin =
      sellingPrice ?? existing?.priceMin ?? new Prisma.Decimal(0);
    const priceMax =
      mrp ?? sellingPrice ?? existing?.priceMax ?? new Prisma.Decimal(0);

    if (isCreate || sellingPrice !== undefined) {
      data.sellingPrice = sellingPrice ?? null;
    }
    if (isCreate || mrp !== undefined) {
      data.mrp = mrp ?? null;
    }
    data.priceMin = priceMin;
    data.priceMax = priceMax;
    data.dealerPriceNotes =
      dto.dealerPriceNotes !== undefined
        ? dto.dealerPriceNotes || null
        : priceMin.gt(0) || priceMax.gt(0)
          ? null
          : 'RFQ based buy product';
  } else if (dto.dealerPriceNotes !== undefined) {
    data.dealerPriceNotes = dto.dealerPriceNotes || null;
  }

  if (isCreate || dto.industries !== undefined) {
    data.industries = asJson(dto.industries);
  }
  if (isCreate || dto.useCases !== undefined) {
    data.useCases = asJson(dto.useCases);
  }
  if (isCreate || dto.tags !== undefined) {
    data.tags = asJson(asStringList(dto.tags));
  }
  if (isCreate || dto.features !== undefined) {
    data.features = asJson(dto.features);
  }
  if (isCreate || dto.documents !== undefined) {
    data.documents = asJson(dto.documents);
  }
  if (isCreate || dto.specifications !== undefined) {
    data.specifications = asJson(dto.specifications);
  }
  if (dto.variants !== undefined) {
    data.variants = asJson(dto.variants);
  }
  if (isCreate || dto.isBulkEligible !== undefined) {
    data.isBulkEligible = dto.isBulkEligible ?? true;
  }
  if (isCreate || dto.isActive !== undefined) {
    data.isActive = dto.isActive ?? true;
  }

  return data;
}

function paymentStatusLabel(status: PaymentStatus) {
  if (status === PaymentStatus.COMPLETED || status === PaymentStatus.PAID) {
    return 'Completed';
  }

  return status
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly restockNotifications: RestockNotificationService,
    private readonly notifications: NotificationService,
  ) {}

  async getDashboard() {
    const [
      orderCount,
      quoteCount,
      customerCount,
      dealerCount,
      productCount,
      leadCount,
      lowStockCount,
      outOfStockCount,
      revenueAggregate,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.quote.count(),
      this.prisma.user.count({
        where: {
          role: {
            in: ['REGISTERED_CUSTOMER', 'PERMANENT_CUSTOMER'],
          },
        },
      }),
      this.prisma.user.count({
        where: { role: 'DEALER_DISTRIBUTOR' },
      }),
      this.prisma.product.count({ where: { deletedAt: null } }),
      this.prisma.lead.count(),
      this.prisma.product.count({
        where: { stockStatus: StockStatus.LOW_STOCK, deletedAt: null },
      }),
      this.prisma.product.count({
        where: { stockStatus: StockStatus.OUT_OF_STOCK, deletedAt: null },
      }),
      this.prisma.order.aggregate({
        _sum: {
          totalAmount: true,
        },
        where: {
          paymentStatus: {
            in: [
              PaymentStatus.PAID,
              PaymentStatus.COMPLETED,
              PaymentStatus.PARTIAL,
            ],
          },
        },
      }),
    ]);

    return {
      orderCount,
      quoteCount,
      customerCount,
      dealerCount,
      productCount,
      leadCount,
      lowStockCount,
      outOfStockCount,
      revenue: Number(revenueAggregate._sum.totalAmount ?? 0),
    };
  }

  listCustomers(search?: string) {
    const value = search?.trim();
    return this.prisma.user.findMany({
      where: {
        role: { in: ['REGISTERED_CUSTOMER', 'PERMANENT_CUSTOMER'] },
        ...(value
          ? {
              OR: [
                { fullName: { contains: value, mode: 'insensitive' } },
                { companyName: { contains: value, mode: 'insensitive' } },
                { email: { contains: value, mode: 'insensitive' } },
                { phone: { contains: value } },
                { gstNumber: { contains: value, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        fullName: true,
        companyName: true,
        email: true,
        phone: true,
        gstNumber: true,
        emailVerifiedAt: true,
        isActive: true,
        createdAt: true,
        _count: { select: { orders: true, addresses: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 250,
    });
  }

  async listProducts(filters: {
    search?: string;
    categoryId?: string;
    brandId?: string;
    supplierId?: string;
    stockStatus?: StockStatus;
    isActive?: string;
  }) {
    const search = filters.search?.trim();
    const stockStatus = filters.stockStatus;
    if (stockStatus && !Object.values(StockStatus).includes(stockStatus)) {
      throw new BadRequestException('Invalid stock status filter.');
    }

    let isActive: boolean | undefined;
    if (filters.isActive !== undefined && filters.isActive !== '') {
      if (!['true', 'false'].includes(filters.isActive)) {
        throw new BadRequestException('Invalid active status filter.');
      }
      isActive = filters.isActive === 'true';
    }

    const products = await this.prisma.product.findMany({
      where: {
        deletedAt: null,
        categoryId: filters.categoryId || undefined,
        brandId: filters.brandId || undefined,
        supplierId: filters.supplierId || undefined,
        stockStatus,
        isActive,
        OR: search
          ? [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
              { shortDescription: { contains: search, mode: 'insensitive' } },
              { brand: { name: { contains: search, mode: 'insensitive' } } },
              {
                category: { name: { contains: search, mode: 'insensitive' } },
              },
              {
                supplier: { name: { contains: search, mode: 'insensitive' } },
              },
            ]
          : undefined,
      },
      include: adminProductInclude,
      orderBy: { updatedAt: 'desc' },
      take: 300,
    });

    return products.map((product) => this.formatProduct(product));
  }

  async getProduct(id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: adminProductInclude,
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    return this.formatProduct(product);
  }

  async createProduct(actor: AdminActor, dto: ProductPayloadDto) {
    this.assertPriceMode(dto);
    const warehouse = await this.getPrimaryWarehouse();
    const stockQuantity = dto.stockQuantity ?? 0;
    const reorderLevel = dto.reorderLevel ?? 0;
    const stockStatus =
      dto.stockStatus ?? getStockStatus(stockQuantity, reorderLevel);
    const product = await this.prisma.product.create({
      data: {
        ...(this.productData(dto) as Prisma.ProductUncheckedCreateInput),
        slug: dto.slug ? labelToSlug(dto.slug) : labelToSlug(dto.name),
        stockStatus,
        primaryWarehouseId: warehouse.id,
      },
    });

    await this.prisma.inventoryItem.create({
      data: {
        productId: product.id,
        warehouseId: warehouse.id,
        onHand: stockQuantity,
        reorderLevel,
      },
    });

    await this.createStockHistory({
      actorId: actor.userId,
      productId: product.id,
      warehouseId: warehouse.id,
      type: 'INITIAL_STOCK',
      quantity: stockQuantity,
      beforeQty: 0,
      afterQty: stockQuantity,
      reason: 'Product created',
    });
    await this.audit(actor, 'PRODUCT_CREATED', 'Product', product.id, {
      sku: product.sku,
      stockQuantity,
    });

    return this.getProduct(product.id);
  }

  async updateProduct(
    actor: AdminActor,
    id: string,
    dto: UpdateProductPayloadDto,
  ) {
    const existing = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: adminProductInclude,
    });

    if (!existing) {
      throw new NotFoundException('Product not found.');
    }

    this.assertPriceMode({
      sellingPrice:
        dto.sellingPrice ?? Number(existing.sellingPrice ?? existing.priceMin),
      mrp: dto.mrp ?? Number(existing.mrp ?? existing.priceMax),
      dealerPriceNotes: dto.dealerPriceNotes,
    });

    const product = await this.prisma.product.update({
      where: { id },
      data: this.productData(dto, existing),
      include: adminProductInclude,
    });

    if (dto.stockQuantity !== undefined || dto.reorderLevel !== undefined) {
      await this.setStock(actor, id, {
        quantity: dto.stockQuantity ?? currentStock(existing.inventoryItems),
        reorderLevel:
          dto.reorderLevel ?? existing.inventoryItems[0]?.reorderLevel ?? 0,
        reason: 'Admin product edit',
      });

      return this.getProduct(id);
    }

    await this.audit(actor, 'PRODUCT_UPDATED', 'Product', product.id, {
      sku: product.sku,
    });

    return this.formatProduct(product);
  }

  async deleteProduct(actor: AdminActor, id: string) {
    const product = await this.prisma.product.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });

    await this.audit(actor, 'PRODUCT_DELETED', 'Product', product.id, {
      sku: product.sku,
    });

    return { id: product.id, deleted: true };
  }

  async setStock(actor: AdminActor, id: string, dto: StockAdjustmentDto) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: adminProductInclude,
    });

    if (!product) {
      throw new NotFoundException('Product not found.');
    }

    const warehouse =
      product.primaryWarehouse ?? (await this.getPrimaryWarehouse());
    const beforeQty = currentStock(product.inventoryItems);
    const afterQty = dto.quantity;
    const existingInventory = product.inventoryItems[0];

    const nextStatus = getStockStatus(
      afterQty,
      dto.reorderLevel ?? existingInventory?.reorderLevel ?? 0,
    );
    await this.prisma.$transaction(async (tx) => {
      await tx.inventoryItem.upsert({
        where: {
          productId_warehouseId: {
            productId: product.id,
            warehouseId: warehouse.id,
          },
        },
        update: {
          onHand: afterQty,
          reserved: 0,
          reorderLevel:
            dto.reorderLevel ?? existingInventory?.reorderLevel ?? 0,
        },
        create: {
          productId: product.id,
          warehouseId: warehouse.id,
          onHand: afterQty,
          reorderLevel: dto.reorderLevel ?? 0,
        },
      });
      await tx.product.update({
        where: { id: product.id },
        data: {
          stockStatus: nextStatus,
          isActive: true,
        },
      });
      await tx.inventoryHistory.create({
        data: {
          actorId: actor.userId,
          productId: product.id,
          warehouseId: warehouse.id,
          type: afterQty >= beforeQty ? 'STOCK_IN' : 'STOCK_OUT',
          quantity: Math.abs(afterQty - beforeQty),
          beforeQty,
          afterQty,
          reason: dto.reason ?? 'Admin stock adjustment',
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: 'STOCK_ADJUSTED',
          entityType: 'Product',
          entityId: product.id,
          payload: { beforeQty, afterQty },
        },
      });
    });

    if (beforeQty <= 0 && afterQty > 0) {
      try {
        await this.restockNotifications.notifyRestockedProduct({
          id: product.id,
          name: product.name,
          slug: product.slug,
        });
      } catch {
        this.logger.warn(
          `Restock notifications failed after updating product ${product.id}.`,
        );
      }
    }

    return this.getProduct(product.id);
  }

  async getInventory() {
    const products = await this.prisma.product.findMany({
      where: { deletedAt: null },
      include: adminProductInclude,
      orderBy: { name: 'asc' },
    });
    const history = await this.prisma.inventoryHistory.findMany({
      include: {
        product: {
          select: { name: true, sku: true },
        },
        warehouse: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const rows = products.map((product) => this.formatProduct(product));
    const totalStock = rows.reduce(
      (sum, product) => sum + product.currentStock,
      0,
    );
    const stockValue = rows.reduce(
      (sum, product) =>
        sum +
        product.currentStock *
          Number(product.sellingPrice ?? product.priceMin ?? 0),
      0,
    );

    return {
      totalProducts: rows.length,
      totalStock,
      stockValue,
      lowStockProducts: rows.filter(
        (product) => product.stockStatus === StockStatus.LOW_STOCK,
      ).length,
      outOfStockProducts: rows.filter(
        (product) => product.stockStatus === StockStatus.OUT_OF_STOCK,
      ).length,
      products: rows,
      history,
    };
  }

  listCategories() {
    return this.prisma.category.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
  }

  createCategory(actor: AdminActor, dto: CategoryPayloadDto) {
    return this.prisma.category
      .create({
        data: {
          name: dto.name,
          slug: dto.slug ? labelToSlug(dto.slug) : labelToSlug(dto.name),
          summary: dto.summary,
          description: dto.description,
          isActive: dto.isActive ?? true,
        },
      })
      .then(async (category) => {
        await this.audit(actor, 'CATEGORY_CREATED', 'Category', category.id, {
          name: category.name,
        });
        return category;
      });
  }

  updateCategory(actor: AdminActor, id: string, dto: CategoryPayloadDto) {
    return this.prisma.category
      .update({
        where: { id },
        data: {
          name: dto.name,
          slug: dto.slug ? labelToSlug(dto.slug) : undefined,
          summary: dto.summary,
          description: dto.description,
          isActive: dto.isActive ?? true,
        },
      })
      .then(async (category) => {
        await this.audit(actor, 'CATEGORY_UPDATED', 'Category', category.id, {
          name: category.name,
        });
        return category;
      });
  }

  async deleteCategory(actor: AdminActor, id: string) {
    const category = await this.prisma.category.update({
      where: { id },
      data: { isActive: false, deletedAt: new Date() },
    });
    await this.audit(actor, 'CATEGORY_DELETED', 'Category', category.id, {
      name: category.name,
    });
    return { id, deleted: true };
  }

  listBrands() {
    return this.prisma.brand.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
  }

  createBrand(actor: AdminActor, dto: BrandPayloadDto) {
    return this.prisma.brand
      .create({
        data: {
          name: dto.name,
          slug: dto.slug ? labelToSlug(dto.slug) : labelToSlug(dto.name),
          description: dto.description,
          logoPath: dto.logoPath,
          categorySlugs: asJson(dto.categorySlugs),
          catalogLinks: asJson(dto.catalogLinks),
          isActive: dto.isActive ?? true,
        },
      })
      .then(async (brand) => {
        await this.audit(actor, 'BRAND_CREATED', 'Brand', brand.id, {
          name: brand.name,
        });
        return brand;
      });
  }

  updateBrand(actor: AdminActor, id: string, dto: BrandPayloadDto) {
    return this.prisma.brand
      .update({
        where: { id },
        data: {
          name: dto.name,
          slug: dto.slug ? labelToSlug(dto.slug) : undefined,
          description: dto.description,
          logoPath: dto.logoPath,
          categorySlugs: asJson(dto.categorySlugs),
          catalogLinks: asJson(dto.catalogLinks),
          isActive: dto.isActive ?? true,
        },
      })
      .then(async (brand) => {
        await this.audit(actor, 'BRAND_UPDATED', 'Brand', brand.id, {
          name: brand.name,
        });
        return brand;
      });
  }

  async deleteBrand(actor: AdminActor, id: string) {
    const brand = await this.prisma.brand.update({
      where: { id },
      data: { isActive: false, deletedAt: new Date() },
    });
    await this.audit(actor, 'BRAND_DELETED', 'Brand', brand.id, {
      name: brand.name,
    });
    return { id, deleted: true };
  }

  listSuppliers() {
    return this.prisma.supplier.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
  }

  createSupplier(actor: AdminActor, dto: SupplierPayloadDto) {
    return this.prisma.supplier
      .create({
        data: { ...dto, isActive: dto.isActive ?? true },
      })
      .then(async (supplier) => {
        await this.audit(actor, 'SUPPLIER_CREATED', 'Supplier', supplier.id, {
          name: supplier.name,
        });
        return supplier;
      });
  }

  updateSupplier(actor: AdminActor, id: string, dto: SupplierPayloadDto) {
    return this.prisma.supplier
      .update({
        where: { id },
        data: { ...dto, isActive: dto.isActive ?? true },
      })
      .then(async (supplier) => {
        await this.audit(actor, 'SUPPLIER_UPDATED', 'Supplier', supplier.id, {
          name: supplier.name,
        });
        return supplier;
      });
  }

  async deleteSupplier(actor: AdminActor, id: string) {
    const supplier = await this.prisma.supplier.update({
      where: { id },
      data: { isActive: false, deletedAt: new Date() },
    });
    await this.audit(actor, 'SUPPLIER_DELETED', 'Supplier', supplier.id, {
      name: supplier.name,
    });
    return { id, deleted: true };
  }

  async listOrders() {
    return this.prisma.order.findMany({
      include: { invoices: true, quote: true, user: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateOrder(
    actor: AdminActor,
    id: string,
    dto: UpdateOrderStatusPayloadDto,
  ) {
    const order = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException('Order not found.');
      }
      if (
        dto.status === OrderStatus.CANCELLED &&
        existing.status !== OrderStatus.CANCELLED &&
        !existing.stockRestoredAt
      ) {
        const items = Array.isArray(existing.lineItems)
          ? (existing.lineItems as Array<{
              productId?: string | null;
              quantity?: number;
            }>)
          : [];
        for (const item of items) {
          if (!item.productId || !item.quantity) continue;
          const inventory = await tx.inventoryItem.findFirst({
            where: { productId: item.productId },
            orderBy: { updatedAt: 'asc' },
          });
          if (!inventory) continue;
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
              actorId: actor.userId,
              reference: existing.orderNumber,
              reason: 'Cancelled normal checkout order',
            },
          });
        }
      }
      return tx.order.update({
        where: { id },
        data: {
          status: dto.status,
          paymentStatus: dto.paymentStatus,
          paymentMethod: dto.paymentMethod,
          stockRestoredAt:
            dto.status === OrderStatus.CANCELLED &&
            existing.status !== OrderStatus.CANCELLED &&
            !existing.stockRestoredAt
              ? new Date()
              : undefined,
        },
        include: { invoices: true, user: true },
      });
    });

    await this.audit(actor, 'ORDER_UPDATED', 'Order', order.id, {
      status: dto.status,
      paymentStatus: dto.paymentStatus,
      paymentMethod: dto.paymentMethod,
    });

    return order;
  }

  async listPayments() {
    const orders = await this.prisma.order.findMany({
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((order) => ({
      orderReference: order.orderNumber,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customer:
        order.user?.companyName ??
        order.user?.fullName ??
        (
          order.deliveryAddress as {
            companyName?: string;
            contactName?: string;
          }
        )?.companyName ??
        'Guest customer',
      amount: Number(order.totalAmount),
      method: order.paymentMethod,
      status: paymentStatusLabel(order.paymentStatus),
      rawStatus: order.paymentStatus,
      date: order.createdAt,
    }));
  }

  async listBulkOrders() {
    return this.prisma.bulkOrder.findMany({
      include: {
        product: {
          include: {
            brand: true,
            category: true,
            inventoryItems: true,
          },
        },
        user: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listLeads(type?: LeadType) {
    if (type && !Object.values(LeadType).includes(type)) {
      throw new BadRequestException('Invalid lead type filter.');
    }

    return this.prisma.lead.findMany({
      where: { type },
      include: {
        assignedTo: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
  }

  async listNotifyRequests() {
    return this.prisma.notifyRequest.findMany({
      include: {
        product: {
          include: {
            brand: true,
            category: true,
          },
        },
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
  }

  listNotifications(status?: NotificationStatus) {
    if (status && !Object.values(NotificationStatus).includes(status)) {
      throw new BadRequestException('Invalid notification status filter.');
    }
    return this.prisma.notificationLog.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
  }

  listPasskeyResetRequests(status?: PasskeyResetStatus) {
    if (status && !Object.values(PasskeyResetStatus).includes(status)) {
      throw new BadRequestException('Invalid passkey reset status filter.');
    }

    return this.prisma.passkeyResetRequest.findMany({
      where: { status },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            companyName: true,
            role: true,
            isActive: true,
          },
        },
        reviewedByAdmin: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { requestedAt: 'desc' },
      take: 300,
    });
  }

  listSecurityLogs() {
    return this.prisma.securityLog.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
  }

  async approvePasskeyReset(actor: AdminActor, dto: PasskeyResetReviewDto) {
    const request = await this.prisma.passkeyResetRequest.findUnique({
      where: { id: dto.requestId },
      include: { user: true },
    });

    if (!request || request.status !== PasskeyResetStatus.PENDING) {
      throw new NotFoundException('Pending passkey reset request not found.');
    }
    if (!CUSTOMER_RECOVERY_ROLES.has(request.user.role)) {
      throw new BadRequestException(
        'Only customer passkey reset requests can be approved here.',
      );
    }

    const passkey = generatePasskey();
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: request.userId },
        data: {
          passkeyHash: await hashPasskey(passkey),
          passkeyCreatedAt: request.user.passkeyCreatedAt ?? now,
          passkeyLastRotatedAt: now,
          passkeyMustRotate: false,
          failedLoginAttempts: 0,
          loginLockedUntil: null,
          failedRecoveryAttempts: 0,
          recoveryLockedUntil: null,
        },
      });
      await tx.passkeyResetRequest.update({
        where: { id: request.id },
        data: {
          status: PasskeyResetStatus.APPROVED,
          reviewedAt: now,
          reviewedByAdminId: actor.userId,
          notes: dto.notes,
        },
      });
      await tx.securityLog.create({
        data: {
          userId: request.userId,
          eventType: 'PASSKEY_RESET_APPROVED',
          success: true,
          message: 'Admin approved passkey reset and generated a new passkey.',
          metadata: { requestId: request.id, reviewedByAdminId: actor.userId },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: 'PASSKEY_RESET_APPROVED',
          entityType: 'PasskeyResetRequest',
          entityId: request.id,
          payload: { userId: request.userId },
        },
      });
    });

    return {
      success: true,
      requestId: request.id,
      passkey,
      showPasskeyOnce: true,
      message:
        'New passkey generated. Share it securely with the verified customer. It will not be shown again.',
    };
  }

  async rejectPasskeyReset(actor: AdminActor, dto: PasskeyResetReviewDto) {
    const request = await this.prisma.passkeyResetRequest.findUnique({
      where: { id: dto.requestId },
    });

    if (!request || request.status !== PasskeyResetStatus.PENDING) {
      throw new NotFoundException('Pending passkey reset request not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.passkeyResetRequest.update({
        where: { id: request.id },
        data: {
          status: PasskeyResetStatus.REJECTED,
          reviewedAt: new Date(),
          reviewedByAdminId: actor.userId,
          notes: dto.notes,
        },
      });
      await tx.securityLog.create({
        data: {
          userId: request.userId,
          eventType: 'PASSKEY_RESET_REJECTED',
          success: true,
          message: 'Admin rejected passkey reset request.',
          metadata: { requestId: request.id, reviewedByAdminId: actor.userId },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.userId,
          action: 'PASSKEY_RESET_REJECTED',
          entityType: 'PasskeyResetRequest',
          entityId: request.id,
          payload: { userId: request.userId },
        },
      });
    });

    return {
      success: true,
      requestId: request.id,
      message: 'Passkey reset request rejected.',
    };
  }

  retryNotification(id: string) {
    return this.notifications.dispatch(id);
  }

  async updateBulkOrder(
    actor: AdminActor,
    id: string,
    dto: UpdateBulkOrderStatusDto,
  ) {
    const bulkOrder = await this.prisma.bulkOrder.update({
      where: { id },
      data: { status: dto.status },
      include: { product: true },
    });

    await this.audit(actor, 'BULK_ORDER_UPDATED', 'BulkOrder', bulkOrder.id, {
      status: bulkOrder.status,
    });

    return bulkOrder;
  }

  async getReports() {
    const [orders, products, categories, brands, payments] = await Promise.all([
      this.prisma.order.findMany({ orderBy: { createdAt: 'asc' } }),
      this.prisma.product.findMany({
        where: { deletedAt: null },
        include: { brand: true, category: true, inventoryItems: true },
      }),
      this.prisma.category.findMany({ where: { deletedAt: null } }),
      this.prisma.brand.findMany({ where: { deletedAt: null } }),
      this.listPayments(),
    ]);

    const salesByMonth = new Map<string, number>();
    const ordersByDay = new Map<string, number>();
    const paymentMethod = new Map<string, number>();
    const paymentStatus = new Map<string, number>();
    const topProducts = new Map<
      string,
      { quantity: number; revenue: number }
    >();

    for (const order of orders) {
      const monthKey = order.createdAt.toISOString().slice(0, 7);
      const dayKey = order.createdAt.toISOString().slice(0, 10);
      salesByMonth.set(
        monthKey,
        (salesByMonth.get(monthKey) ?? 0) + Number(order.totalAmount),
      );
      ordersByDay.set(dayKey, (ordersByDay.get(dayKey) ?? 0) + 1);
      paymentMethod.set(
        order.paymentMethod,
        (paymentMethod.get(order.paymentMethod) ?? 0) + 1,
      );
      paymentStatus.set(
        paymentStatusLabel(order.paymentStatus),
        (paymentStatus.get(paymentStatusLabel(order.paymentStatus)) ?? 0) + 1,
      );

      const lineItems = Array.isArray(order.lineItems)
        ? (order.lineItems as Array<{
            description?: string;
            quantity?: number;
            totalAmount?: number;
          }>)
        : [];
      for (const item of lineItems) {
        const key = item.description ?? 'Unknown item';
        const current = topProducts.get(key) ?? { quantity: 0, revenue: 0 };
        current.quantity += Number(item.quantity ?? 0);
        current.revenue += Number(item.totalAmount ?? 0);
        topProducts.set(key, current);
      }
    }

    const inventoryRows = products.map((product) => {
      const quantity = currentStock(product.inventoryItems);
      return {
        id: product.id,
        name: product.name,
        sku: product.sku,
        brand: product.brand.name,
        category: product.category.name,
        stock: quantity,
        status: product.stockStatus,
        value: quantity * Number(product.sellingPrice ?? product.priceMin ?? 0),
      };
    });

    return {
      totals: {
        sales: orders.reduce(
          (sum, order) => sum + Number(order.totalAmount),
          0,
        ),
        orders: orders.length,
        customers: await this.prisma.user.count({
          where: {
            role: { in: ['REGISTERED_CUSTOMER', 'PERMANENT_CUSTOMER'] },
          },
        }),
        averageOrderValue:
          orders.length === 0
            ? 0
            : orders.reduce(
                (sum, order) => sum + Number(order.totalAmount),
                0,
              ) / orders.length,
        inventoryValue: inventoryRows.reduce(
          (sum, item) => sum + item.value,
          0,
        ),
      },
      salesByMonth: mapToSeries(salesByMonth),
      ordersByDay: mapToSeries(ordersByDay),
      paymentMethod: mapToSeries(paymentMethod),
      paymentStatus: mapToSeries(paymentStatus),
      topProducts: Array.from(topProducts.entries())
        .map(([name, value]) => ({ name, ...value }))
        .sort((left, right) => right.quantity - left.quantity)
        .slice(0, 10),
      categorySales: categories.map((category) => ({
        name: category.name,
        products: products.filter(
          (product) => product.categoryId === category.id,
        ).length,
      })),
      brandSales: brands.map((brand) => ({
        name: brand.name,
        products: products.filter((product) => product.brandId === brand.id)
          .length,
      })),
      lowStock: inventoryRows.filter(
        (item) => item.status === StockStatus.LOW_STOCK,
      ),
      outOfStock: inventoryRows.filter(
        (item) => item.status === StockStatus.OUT_OF_STOCK,
      ),
      inventory: inventoryRows,
      payments,
    };
  }

  private productData(
    dto: Partial<ProductPayloadDto>,
    existing?: { priceMin: Prisma.Decimal; priceMax: Prisma.Decimal },
  ): Prisma.ProductUncheckedCreateInput | Prisma.ProductUncheckedUpdateInput {
    return buildProductData(dto, existing);
  }

  private assertPriceMode(dto: Partial<ProductPayloadDto>) {
    const hasPrice = dto.sellingPrice !== undefined || dto.mrp !== undefined;
    if (!hasPrice && dto.stockStatus !== StockStatus.MADE_TO_ORDER) {
      return;
    }

    if (dto.sellingPrice !== undefined && Number(dto.sellingPrice) < 0) {
      throw new BadRequestException('Selling price must be a valid number.');
    }

    if (dto.mrp !== undefined && Number(dto.mrp) < 0) {
      throw new BadRequestException('MRP must be a valid number.');
    }
  }

  private async getPrimaryWarehouse() {
    const existing = await this.prisma.warehouse.findFirst({
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });

    if (existing) {
      return existing;
    }

    return this.prisma.warehouse.create({
      data: {
        code: 'AHM-MAIN',
        name: 'Ahmedabad Main Warehouse',
        city: 'Ahmedabad',
        isPrimary: true,
      },
    });
  }

  private async createStockHistory(data: {
    actorId?: string;
    productId: string;
    warehouseId?: string;
    type: string;
    quantity: number;
    beforeQty: number;
    afterQty: number;
    reason?: string;
    reference?: string;
  }) {
    return this.prisma.inventoryHistory.create({
      data,
    });
  }

  private formatProduct(
    product: Prisma.ProductGetPayload<{ include: typeof adminProductInclude }>,
  ) {
    const stock = currentStock(product.inventoryItems);
    return {
      ...product,
      mrp: product.mrp === null ? null : Number(product.mrp),
      sellingPrice:
        product.sellingPrice === null ? null : Number(product.sellingPrice),
      priceMin: Number(product.priceMin),
      priceMax: Number(product.priceMax),
      currentStock: stock,
      reorderLevel: product.inventoryItems[0]?.reorderLevel ?? 0,
      effectiveStockStatus: getStockStatus(
        stock,
        product.inventoryItems[0]?.reorderLevel ?? 0,
      ),
    };
  }

  private audit(
    actor: AdminActor,
    action: string,
    entityType: string,
    entityId: string,
    payload?: Prisma.InputJsonValue,
  ) {
    return this.prisma.auditLog.create({
      data: {
        actorId: actor.userId,
        action,
        entityType,
        entityId,
        payload,
      },
    });
  }
}

function mapToSeries(map: Map<string, number>) {
  return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
}
