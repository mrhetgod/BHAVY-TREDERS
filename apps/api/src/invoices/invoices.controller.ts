import {
  Controller,
  Get,
  Param,
  Query,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response, Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { AppRole } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { InvoicesService } from './invoices.service';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    role: AppRole;
  };
};

@ApiTags('Invoices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Roles(
    AppRole.REGISTERED_CUSTOMER,
    AppRole.PERMANENT_CUSTOMER,
    AppRole.DEALER_DISTRIBUTOR,
    AppRole.SALES_EXECUTIVE,
    AppRole.ADMIN,
    AppRole.SUPER_ADMIN,
  )
  @Get()
  getInvoices(
    @Req() request: AuthenticatedRequest,
    @Query('search') search?: string,
    @Query('month') month?: string,
    @Query('year') year?: string,
  ) {
    return this.invoicesService.getInvoicesForUser(request.user, {
      search,
      month: month ? Number(month) : undefined,
      year: year ? Number(year) : undefined,
    });
  }

  @Roles(
    AppRole.REGISTERED_CUSTOMER,
    AppRole.PERMANENT_CUSTOMER,
    AppRole.DEALER_DISTRIBUTOR,
    AppRole.SALES_EXECUTIVE,
    AppRole.ADMIN,
    AppRole.SUPER_ADMIN,
  )
  @Get('download')
  async downloadInvoicePdf(
    @Req() request: AuthenticatedRequest,
    @Query('invoiceNumber') invoiceNumber: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const safeFileName = invoiceNumber.replace(/[^\w.-]+/g, '-');
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFileName}.pdf"`,
    );
    return this.invoicesService.createInvoicePdf(invoiceNumber, request.user);
  }

  @Roles(
    AppRole.REGISTERED_CUSTOMER,
    AppRole.PERMANENT_CUSTOMER,
    AppRole.DEALER_DISTRIBUTOR,
    AppRole.SALES_EXECUTIVE,
    AppRole.ADMIN,
    AppRole.SUPER_ADMIN,
  )
  @Get(':invoiceNumber/pdf')
  async getInvoicePdf(
    @Req() request: AuthenticatedRequest,
    @Param('invoiceNumber') invoiceNumber: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const safeFileName = invoiceNumber.replace(/[^\w.-]+/g, '-');
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFileName}.pdf"`,
    );
    return this.invoicesService.createInvoicePdf(invoiceNumber, request.user);
  }
}
