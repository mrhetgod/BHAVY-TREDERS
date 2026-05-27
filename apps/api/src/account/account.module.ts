import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';

@Module({
  imports: [PrismaModule, NotificationsModule],
  controllers: [AccountController],
  providers: [AccountService, MutationOriginGuard],
})
export class AccountModule {}
