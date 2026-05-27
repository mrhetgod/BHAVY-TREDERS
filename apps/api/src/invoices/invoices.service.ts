import { Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import PDFDocument from 'pdfkit';
import { AppRole } from '../common/enums/role.enum';
import { PrismaService } from '../prisma/prisma.service';

type InvoiceActor = {
  userId: string;
  role: AppRole;
};

type InvoiceFilters = {
  search?: string;
  month?: number;
  year?: number;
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

type InvoiceLineItem = {
  description: string;
  hsnCode?: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  gstRate?: number;
  discountPercent?: number;
  taxableValue?: number;
};

type SellerDetails = {
  name: string;
  addressLines: string[];
  phones: string[];
  msmeNumber: string;
  udyam: string;
  gstin: string;
  stateName: string;
  stateCode: string;
  email: string;
  pan: string;
};

type BankDetails = {
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  branchIfsc: string;
};

const adminRoles = [
  AppRole.ADMIN,
  AppRole.SUPER_ADMIN,
  AppRole.SALES_EXECUTIVE,
];

const defaultSeller: SellerDetails = {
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

const defaultBank: BankDetails = {
  accountHolderName: 'BHAVY TRADERS',
  bankName: 'HDFC BANK',
  accountNumber: '50200007530020',
  branchIfsc: 'MAKARBA BRANCH & HDFC0003920',
};

function currency(value: number | string | Prisma.Decimal | null | undefined) {
  const numeric =
    value instanceof Prisma.Decimal ? value.toNumber() : Number(value ?? 0);
  return numeric.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function compactDate(date: Date) {
  return date
    .toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
    })
    .replace(/ /g, '-');
}

function roundCurrency(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

const ones = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const tens = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function belowHundred(value: number) {
  if (value < 20) {
    return ones[value];
  }

  return `${tens[Math.floor(value / 10)]}${value % 10 ? ` ${ones[value % 10]}` : ''}`;
}

function belowThousand(value: number) {
  const hundred = Math.floor(value / 100);
  const rest = value % 100;

  return `${hundred ? `${ones[hundred]} Hundred` : ''}${hundred && rest ? ' ' : ''}${rest ? belowHundred(rest) : ''}`.trim();
}

function numberToWords(value: number) {
  if (value === 0) {
    return 'Zero';
  }

  const crore = Math.floor(value / 10000000);
  value %= 10000000;
  const lakh = Math.floor(value / 100000);
  value %= 100000;
  const thousand = Math.floor(value / 1000);
  value %= 1000;

  return [
    crore ? `${belowThousand(crore)} Crore` : '',
    lakh ? `${belowThousand(lakh)} Lakh` : '',
    thousand ? `${belowThousand(thousand)} Thousand` : '',
    value ? belowThousand(value) : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function rupeesInWords(value: number, includePaise = false) {
  const rupees = Math.floor(Math.abs(value));
  const paise = Math.round((Math.abs(value) - rupees) * 100);
  const rupeesText = `Indian Rupees ${numberToWords(rupees)}`;

  if (includePaise && paise > 0) {
    return `${rupeesText} and ${numberToWords(paise)} paise Only`;
  }

  return `${rupeesText} Only`;
}

function asJson<T>(value: unknown, fallback: T): T {
  return value && typeof value === 'object' ? (value as T) : fallback;
}

function line(
  doc: PDFKit.PDFDocument,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  doc.moveTo(x1, y1).lineTo(x2, y2).stroke();
}

function rect(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  doc.rect(x, y, width, height).stroke();
}

function labelValue(
  doc: PDFKit.PDFDocument,
  label: string,
  value: string | undefined | null,
  x: number,
  y: number,
  width: number,
) {
  doc.font('Helvetica').fontSize(8).text(label, x, y, { width });
  if (value) {
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(value, x, y + 11, { width });
  }
}

function addressBlock(
  doc: PDFKit.PDFDocument,
  title: string,
  details: InvoiceAddress,
  x: number,
  y: number,
  width: number,
) {
  doc.font('Helvetica').fontSize(8).text(title, x, y, { width });
  doc
    .font('Helvetica-Bold')
    .fontSize(10)
    .text(details.companyName ?? details.contactName ?? 'Customer', x, y + 14, {
      width,
    });
  doc
    .font('Helvetica')
    .fontSize(9)
    .text(
      [
        details.addressLine1,
        details.addressLine2,
        [details.city, details.postalCode].filter(Boolean).join('-'),
      ]
        .filter(Boolean)
        .join('\n'),
      x,
      y + 30,
      { width, lineGap: 2 },
    );
  doc
    .font('Helvetica')
    .fontSize(9)
    .text(`GSTIN/UIN        : ${details.gstNumber ?? ''}`, x, y + 62, {
      width,
    });
  doc
    .font('Helvetica')
    .fontSize(9)
    .text(
      `State Name       : ${details.state ?? 'Gujarat'}, Code : ${details.stateCode ?? '24'}`,
      x,
      y + 75,
      {
        width,
      },
    );
}

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  async getInvoicesForUser(actor: InvoiceActor, filters: InvoiceFilters = {}) {
    const where: Prisma.InvoiceWhereInput = adminRoles.includes(actor.role)
      ? {}
      : {
          OR: [
            { order: { userId: actor.userId } },
            { quote: { customerId: actor.userId } },
          ],
        };

    const andFilters: Prisma.InvoiceWhereInput[] = [];

    if (filters.search) {
      andFilters.push({
        OR: [
          { invoiceNumber: { contains: filters.search, mode: 'insensitive' } },
          {
            order: {
              orderNumber: { contains: filters.search, mode: 'insensitive' },
            },
          },
        ],
      });
    }

    if (filters.month) {
      andFilters.push({ invoiceMonth: filters.month });
    }

    if (filters.year) {
      andFilters.push({ invoiceYear: filters.year });
    }

    if (andFilters.length > 0) {
      where.AND = andFilters;
    }

    return this.prisma.invoice.findMany({
      where,
      include: {
        order: {
          include: {
            user: true,
          },
        },
        quote: true,
      },
      orderBy: { issuedAt: 'desc' },
    });
  }

  async createInvoicePdf(invoiceNumber: string, actor: InvoiceActor) {
    const invoice = await this.prisma.invoice.findFirst({
      where: {
        invoiceNumber,
        ...(adminRoles.includes(actor.role)
          ? {}
          : {
              OR: [
                { order: { userId: actor.userId } },
                { quote: { customerId: actor.userId } },
              ],
            }),
      },
      include: {
        order: {
          include: {
            user: true,
          },
        },
        quote: true,
      },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }

    const buffer = await this.renderInvoicePdf({
      invoiceNumber: invoice.invoiceNumber,
      invoiceType: invoice.invoiceType,
      subtotal: invoice.subtotal.toNumber(),
      gstAmount: invoice.gstAmount.toNumber(),
      totalAmount: invoice.totalAmount.toNumber(),
      roundOff: invoice.roundOff.toNumber(),
      issuedAt: invoice.issuedAt,
      orderDate:
        invoice.orderDate ?? invoice.order?.createdAt ?? invoice.issuedAt,
      orderNumber: invoice.order?.orderNumber ?? '',
      seller: asJson<SellerDetails>(invoice.sellerDetails, defaultSeller),
      bank: asJson<BankDetails>(invoice.bankDetails, defaultBank),
      consignee: asJson<InvoiceAddress>(
        invoice.consigneeDetails ?? invoice.order?.deliveryAddress,
        {},
      ),
      buyer: asJson<InvoiceAddress>(
        invoice.buyerDetails ?? invoice.order?.billingAddress,
        {},
      ),
      dispatch: asJson<Record<string, string | undefined>>(
        invoice.dispatchDetails,
        {},
      ),
      gstBreakdown: asJson<Record<string, number>>(invoice.gstBreakdown, {}),
      lineItems: asJson<InvoiceLineItem[]>(
        invoice.lineItems ?? invoice.order?.lineItems,
        [],
      ),
      amountInWords: invoice.amountInWords,
      taxAmountInWords: invoice.taxAmountInWords,
    });

    return new StreamableFile(buffer);
  }

  private renderInvoicePdf(invoice: {
    invoiceNumber: string;
    invoiceType: string;
    subtotal: number;
    gstAmount: number;
    totalAmount: number;
    roundOff: number;
    issuedAt: Date;
    orderDate: Date;
    orderNumber: string;
    seller: SellerDetails;
    bank: BankDetails;
    consignee: InvoiceAddress;
    buyer: InvoiceAddress;
    dispatch: Record<string, string | undefined>;
    gstBreakdown: Record<string, number>;
    lineItems: InvoiceLineItem[];
    amountInWords?: string | null;
    taxAmountInWords?: string | null;
  }) {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 24,
        bufferPages: false,
        info: {
          Title: `${invoice.invoiceType} ${invoice.invoiceNumber}`,
          Author: invoice.seller.name,
        },
      });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Uint8Array) => chunks.push(Buffer.from(chunk)));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const copies = [
        'ORIGINAL FOR RECIPIENT',
        'DUPLICATE FOR TRANSPORTER',
        'TRIPLICATE FOR SUPPLIER',
      ];

      copies.forEach((copy, index) => {
        if (index > 0) {
          doc.addPage();
        }

        this.drawInvoicePage(doc, invoice, copy);
      });

      doc.end();
    });
  }

  private drawInvoicePage(
    doc: PDFKit.PDFDocument,
    invoice: Parameters<InvoicesService['renderInvoicePdf']>[0],
    copyLabel: string,
  ) {
    const left = 24;
    const top = 24;
    const width = 547;
    const right = left + width;

    doc.lineWidth(0.45).strokeColor('#9ca3af').fillColor('#111827');
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('TAX INVOICE', left, top - 12, {
        width,
        align: 'center',
      });
    doc
      .font('Helvetica-Oblique')
      .fontSize(9)
      .text(`(${copyLabel})`, right - 160, top - 9, {
        width: 150,
        align: 'right',
      });

    rect(doc, left, top, width, 95);
    line(doc, left + 298, top, left + 298, top + 280);
    line(doc, left, top + 95, left + 298, top + 95);
    line(doc, left, top + 185, left + 298, top + 185);

    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#075da5')
      .text('BT', left + 17, top + 24, {
        width: 60,
        align: 'center',
      });
    doc.strokeColor('#075da5').lineWidth(4);
    line(doc, left + 18, top + 67, left + 71, top + 18);
    doc.strokeColor('#9ca3af').lineWidth(0.45);

    doc
      .font('Helvetica-Bold')
      .fillColor('#111827')
      .fontSize(10)
      .text(invoice.seller.name, left + 75, top + 8, {
        width: 210,
      });
    doc
      .font('Helvetica')
      .fontSize(8)
      .text(
        [
          ...invoice.seller.addressLines,
          `M-${invoice.seller.phones.join(',')}`,
          `MSME NUMBER- ${invoice.seller.msmeNumber}`,
          `UDYAM : ${invoice.seller.udyam}`,
          `GSTIN/UIN: ${invoice.seller.gstin}`,
          `State Name :  ${invoice.seller.stateName}, Code : ${invoice.seller.stateCode}`,
          `E-Mail : ${invoice.seller.email}`,
        ].join('\n'),
        left + 75,
        top + 21,
        { width: 210, lineGap: 0.2 },
      );

    addressBlock(
      doc,
      'Consignee (Ship to)',
      invoice.consignee,
      left + 4,
      top + 100,
      285,
    );
    addressBlock(
      doc,
      'Buyer (Bill to)',
      invoice.buyer,
      left + 4,
      top + 190,
      285,
    );

    const metaX = left + 300;
    const metaW = width - 300;
    const colW = metaW / 2;
    for (let row = 0; row < 6; row += 1) {
      line(doc, metaX, top + row * 24, right, top + row * 24);
    }
    line(doc, metaX + colW, top, metaX + colW, top + 120);
    line(doc, metaX, top + 120, right, top + 120);

    labelValue(
      doc,
      'Invoice No.',
      invoice.invoiceNumber,
      metaX + 4,
      top + 5,
      colW - 8,
    );
    labelValue(
      doc,
      'Dated',
      compactDate(invoice.issuedAt),
      metaX + colW + 4,
      top + 5,
      colW - 8,
    );
    labelValue(
      doc,
      'Delivery Note',
      invoice.orderNumber,
      metaX + 4,
      top + 29,
      colW - 8,
    );
    labelValue(
      doc,
      'Mode/Terms of Payment',
      invoice.dispatch.modeTermsOfPayment,
      metaX + colW + 4,
      top + 29,
      colW - 8,
    );
    labelValue(
      doc,
      'Reference No. & Date.',
      invoice.dispatch.referenceNumber,
      metaX + 4,
      top + 53,
      colW - 8,
    );
    labelValue(
      doc,
      'Other References',
      invoice.buyer.phone ?? invoice.consignee.phone,
      metaX + colW + 4,
      top + 53,
      colW - 8,
    );
    labelValue(
      doc,
      "Buyer's Order No.",
      invoice.dispatch.buyerOrderNumber,
      metaX + 4,
      top + 77,
      colW - 8,
    );
    labelValue(
      doc,
      'Dated',
      compactDate(invoice.orderDate),
      metaX + colW + 4,
      top + 77,
      colW - 8,
    );
    labelValue(
      doc,
      'Dispatch Doc No.',
      invoice.dispatch.dispatchDocNumber ?? invoice.invoiceNumber,
      metaX + 4,
      top + 101,
      colW - 8,
    );
    labelValue(
      doc,
      'Delivery Note Date',
      compactDate(invoice.orderDate),
      metaX + colW + 4,
      top + 101,
      colW - 8,
    );
    labelValue(
      doc,
      'Dispatched through',
      invoice.dispatch.dispatchedThrough,
      metaX + 4,
      top + 126,
      colW - 8,
    );
    labelValue(
      doc,
      'Destination',
      invoice.dispatch.destination,
      metaX + colW + 4,
      top + 126,
      colW - 8,
    );
    doc
      .font('Helvetica')
      .fontSize(8)
      .text('Terms of Delivery', metaX + 4, top + 151, {
        width: metaW - 8,
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(invoice.dispatch.termsOfDelivery ?? '', metaX + 4, top + 164, {
        width: metaW - 8,
      });

    const tableTop = top + 280;
    const headerH = 28;
    const rowAreaH = 200;
    const col = {
      sl: left,
      desc: left + 12,
      hsn: left + 212,
      gst: left + 267,
      qty: left + 300,
      rate: left + 356,
      per: left + 411,
      disc: left + 434,
      amt: left + 470,
    };

    rect(doc, left, tableTop, width, headerH + rowAreaH + 18);
    line(doc, left, tableTop + headerH, right, tableTop + headerH);
    [
      col.desc,
      col.hsn,
      col.gst,
      col.qty,
      col.rate,
      col.per,
      col.disc,
      col.amt,
    ].forEach((x) =>
      line(doc, x, tableTop, x, tableTop + headerH + rowAreaH + 18),
    );

    doc.font('Helvetica').fontSize(8);
    doc.text('Sl', col.sl + 3, tableTop + 7, { width: 10 });
    doc.text('No.', col.sl + 2, tableTop + 21, { width: 12 });
    doc.text('Description of Goods', col.desc + 45, tableTop + 7, {
      width: 140,
    });
    doc.text('HSN/SAC', col.hsn + 4, tableTop + 7, {
      width: 45,
      align: 'center',
    });
    doc.text('GST\nRate', col.gst + 4, tableTop + 7, {
      width: 27,
      align: 'center',
    });
    doc.text('Quantity', col.qty + 5, tableTop + 7, {
      width: 45,
      align: 'center',
    });
    doc.text('Rate', col.rate + 5, tableTop + 7, {
      width: 45,
      align: 'center',
    });
    doc.text('per', col.per + 3, tableTop + 7, { width: 20, align: 'center' });
    doc.text('Disc. %', col.disc + 4, tableTop + 7, {
      width: 30,
      align: 'center',
    });
    doc.text('Amount', col.amt + 6, tableTop + 7, {
      width: 65,
      align: 'center',
    });

    let itemY = tableTop + headerH + 11;
    invoice.lineItems.forEach((item, i) => {
      const taxableValue =
        item.taxableValue ?? roundCurrency(item.quantity * item.unitPrice);
      doc
        .font('Helvetica')
        .fontSize(9)
        .text(String(i + 1), col.sl + 4, itemY);
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .text(item.description, col.desc + 3, itemY, { width: 190 });
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .text(item.hsnCode ?? '', col.hsn + 2, itemY, {
          width: 50,
        });
      doc.text(`${item.gstRate ?? 18} %`, col.gst + 2, itemY, {
        width: 28,
        align: 'right',
      });
      doc
        .font('Helvetica-Bold')
        .text(
          `${item.quantity.toFixed(3)} ${item.unit ?? 'PCS'}`,
          col.qty + 2,
          itemY,
          {
            width: 52,
            align: 'right',
          },
        );
      doc
        .font('Helvetica')
        .text(currency(item.unitPrice), col.rate + 2, itemY, {
          width: 48,
          align: 'right',
        });
      doc.text(item.unit ?? 'PCS', col.per + 3, itemY, { width: 20 });
      doc.text(
        item.discountPercent ? String(item.discountPercent) : '',
        col.disc + 3,
        itemY,
        {
          width: 28,
          align: 'right',
        },
      );
      doc
        .font('Helvetica-Bold')
        .text(currency(taxableValue), col.amt + 3, itemY, {
          width: 70,
          align: 'right',
        });
      itemY += 13;
    });

    const totalsY = tableTop + headerH + 85;
    doc
      .font('Helvetica')
      .fontSize(10)
      .text(currency(invoice.subtotal), col.amt + 3, totalsY, {
        width: 70,
        align: 'right',
      });
    doc
      .font('Helvetica-BoldOblique')
      .fontSize(9)
      .text('C GST', col.desc + 120, totalsY + 24, {
        width: 80,
        align: 'right',
      });
    doc.text('S GST', col.desc + 120, totalsY + 38, {
      width: 80,
      align: 'right',
    });
    doc.text('ROUND OFF', col.desc + 120, totalsY + 52, {
      width: 80,
      align: 'right',
    });
    doc
      .font('Helvetica-Bold')
      .text(currency(invoice.gstAmount / 2), col.amt + 3, totalsY + 24, {
        width: 70,
        align: 'right',
      });
    doc.text(currency(invoice.gstAmount / 2), col.amt + 3, totalsY + 38, {
      width: 70,
      align: 'right',
    });
    doc.text(currency(invoice.roundOff), col.amt + 3, totalsY + 52, {
      width: 70,
      align: 'right',
    });

    const totalQty = invoice.lineItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );
    const quantityUnits = Array.from(
      new Set(invoice.lineItems.map((item) => item.unit ?? 'PCS')),
    );
    const totalQtyLabel =
      quantityUnits.length === 1
        ? `${totalQty.toFixed(3)} ${quantityUnits[0]}`
        : `${totalQty.toFixed(3)} Units`;
    const tableTotalY = tableTop + headerH + rowAreaH;
    line(doc, left, tableTotalY, right, tableTotalY);
    doc
      .font('Helvetica')
      .fontSize(9)
      .text('Total', col.desc + 160, tableTotalY + 5, {
        width: 40,
      });
    doc
      .font('Helvetica-Bold')
      .text(totalQtyLabel, col.qty + 2, tableTotalY + 5, {
        width: 52,
        align: 'right',
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(
        `INR ${currency(invoice.totalAmount)}`,
        col.amt - 10,
        tableTotalY + 3,
        {
          width: 85,
          align: 'right',
        },
      );

    const wordsTop = tableTop + headerH + rowAreaH + 18;
    rect(doc, left, wordsTop, width, 29);
    doc
      .font('Helvetica')
      .fontSize(8)
      .text('Amount Chargeable (in words)', left + 4, wordsTop + 4);
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(
        invoice.amountInWords ?? rupeesInWords(invoice.totalAmount),
        left + 4,
        wordsTop + 16,
        {
          width: 430,
        },
      );
    doc
      .font('Helvetica-Oblique')
      .fontSize(8)
      .text('E. & O.E', right - 50, wordsTop + 7, {
        width: 45,
        align: 'right',
      });

    const gstTop = wordsTop + 29;
    rect(doc, left, gstTop, width, 51);
    const gst = {
      taxableValue: invoice.gstBreakdown.taxableValue ?? invoice.subtotal,
      cgstRate: invoice.gstBreakdown.cgstRate ?? 9,
      cgstAmount:
        invoice.gstBreakdown.cgstAmount ?? roundCurrency(invoice.gstAmount / 2),
      sgstRate: invoice.gstBreakdown.sgstRate ?? 9,
      sgstAmount:
        invoice.gstBreakdown.sgstAmount ?? roundCurrency(invoice.gstAmount / 2),
      totalTaxAmount: invoice.gstBreakdown.totalTaxAmount ?? invoice.gstAmount,
    };
    const gstCols = [
      left + 270,
      left + 325,
      left + 390,
      left + 455,
      left + 505,
    ];
    gstCols.forEach((x) => line(doc, x, gstTop, x, gstTop + 51));
    line(doc, left + 270, gstTop + 24, right, gstTop + 24);
    doc
      .font('Helvetica')
      .fontSize(8)
      .text('Taxable\nValue', left + 232, gstTop + 8, {
        width: 35,
        align: 'right',
      });
    doc.text('CGST', left + 303, gstTop + 5, { width: 55, align: 'center' });
    doc.text('SGST/UTGST', left + 382, gstTop + 5, {
      width: 70,
      align: 'center',
    });
    doc.text('Total\nTax Amount', left + 505, gstTop + 8, {
      width: 60,
      align: 'center',
    });
    doc.text('Rate', left + 273, gstTop + 28, { width: 48, align: 'right' });
    doc.text('Amount', left + 330, gstTop + 28, { width: 56, align: 'right' });
    doc.text('Rate', left + 392, gstTop + 28, { width: 48, align: 'right' });
    doc.text('Amount', left + 456, gstTop + 28, { width: 46, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(8)
      .text(currency(gst.taxableValue), left + 225, gstTop + 40, {
        width: 45,
        align: 'right',
      });
    doc.text(`${gst.cgstRate}%`, left + 275, gstTop + 40, {
      width: 48,
      align: 'right',
    });
    doc.text(currency(gst.cgstAmount), left + 330, gstTop + 40, {
      width: 56,
      align: 'right',
    });
    doc.text(`${gst.sgstRate}%`, left + 395, gstTop + 40, {
      width: 48,
      align: 'right',
    });
    doc.text(currency(gst.sgstAmount), left + 455, gstTop + 40, {
      width: 48,
      align: 'right',
    });
    doc.text(currency(gst.totalTaxAmount), left + 507, gstTop + 40, {
      width: 58,
      align: 'right',
    });
    doc
      .font('Helvetica-Bold')
      .text('Total:', left + 202, gstTop + 40, { width: 34, align: 'right' });

    const bottomTop = gstTop + 51;
    rect(doc, left, bottomTop, width, 178);
    line(doc, left, bottomTop + 132, right, bottomTop + 132);
    line(
      doc,
      left + width / 2,
      bottomTop + 132,
      left + width / 2,
      bottomTop + 178,
    );

    doc
      .font('Helvetica')
      .fontSize(8)
      .text('Tax Amount (in words)  :', left + 4, bottomTop + 10);
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(
        invoice.taxAmountInWords ?? rupeesInWords(invoice.gstAmount, true),
        left + 103,
        bottomTop + 10,
        {
          width: 380,
        },
      );
    doc
      .font('Helvetica')
      .fontSize(8)
      .text("Company's PAN", left + 4, bottomTop + 26);
    doc
      .font('Helvetica-Bold')
      .text(`: ${invoice.seller.pan}`, left + 88, bottomTop + 26);
    doc
      .font('Helvetica')
      .fontSize(8)
      .text('Declaration', left + 4, bottomTop + 42);
    doc
      .font('Helvetica')
      .fontSize(8)
      .text(
        'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.',
        left + 4,
        bottomTop + 55,
        { width: 260, lineGap: 1 },
      );
    doc
      .font('Helvetica')
      .fontSize(8)
      .text('Terms and conditions', left + 4, bottomTop + 92);
    doc
      .font('Helvetica')
      .fontSize(8)
      .text(
        'If the material received is incorrect or under query, it must be returned within 4 days of delivery.\nNo material will be accepted for return or exchange after 4 days.',
        left + 4,
        bottomTop + 105,
        { width: 260, lineGap: 1 },
      );

    doc
      .font('Helvetica')
      .fontSize(8)
      .text("Company's Bank Details", left + 275, bottomTop + 91);
    doc.text("A/c Holder's Name", left + 275, bottomTop + 105);
    doc.text('Bank Name', left + 275, bottomTop + 118);
    doc.text('A/c No.', left + 275, bottomTop + 131);
    doc.text('Branch & IFS Code', left + 275, bottomTop + 144);
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(`: ${invoice.bank.accountHolderName}`, left + 360, bottomTop + 105);
    doc.text(`: ${invoice.bank.bankName}`, left + 360, bottomTop + 118);
    doc.text(`: ${invoice.bank.accountNumber}`, left + 360, bottomTop + 131);
    doc.text(`: ${invoice.bank.branchIfsc}`, left + 360, bottomTop + 144, {
      width: 108,
    });

    doc
      .font('Helvetica')
      .fontSize(8)
      .text("Customer's Seal and Signature", left + 4, bottomTop + 140);
    doc
      .font('Helvetica-Bold')
      .text(`for ${invoice.seller.name}`, left + 435, bottomTop + 140, {
        width: 120,
        align: 'center',
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor('#16a34a')
      .text('BT', left + 448, bottomTop + 151, {
        width: 30,
        align: 'center',
      });
    doc
      .fillColor('#111827')
      .font('Helvetica')
      .fontSize(7)
      .text('Authorised Signatory', left + 448, bottomTop + 166, {
        width: 100,
        align: 'center',
      });

    doc
      .font('Helvetica')
      .fontSize(8)
      .text('This is a Computer Generated Invoice', left, bottomTop + 174, {
        width,
        align: 'center',
      });
  }
}
