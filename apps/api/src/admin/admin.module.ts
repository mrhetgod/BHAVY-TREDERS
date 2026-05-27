import { Module } from '@nestjs/common';
import { AdminIpGuard } from '../common/guards/admin-ip.guard';
import { NotificationsModule } from '../notifications/notifications.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';

@Module({
  imports: [NotificationsModule],
  controllers: [AdminController],
  providers: [AdminService, AdminIpGuard, MutationOriginGuard],
})
export class AdminModule {}
