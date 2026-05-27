import { Module } from '@nestjs/common';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { QuotesController } from './quotes.controller';
import { QuotesService } from './quotes.service';

@Module({
  controllers: [QuotesController],
  providers: [QuotesService, MutationOriginGuard],
  exports: [QuotesService],
})
export class QuotesModule {}
