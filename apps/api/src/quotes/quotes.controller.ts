import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Roles } from '../common/decorators/roles.decorator';
import { AppRole } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { QuotesService } from './quotes.service';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    role: AppRole;
  };
};

@ApiTags('Quotes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Roles(AppRole.SALES_EXECUTIVE, AppRole.ADMIN, AppRole.SUPER_ADMIN)
  @UseGuards(MutationOriginGuard)
  @Post()
  createQuote(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateQuoteDto,
  ) {
    return this.quotesService.createQuote(request.user.userId, dto);
  }

  @Get()
  getQuotes(@Req() request: AuthenticatedRequest) {
    return this.quotesService.getQuotesForUser(request.user.userId);
  }
}
