import { Module } from '@nestjs/common';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { PublicFormProtectionModule } from '../common/security/public-form-protection.module';

@Module({
  imports: [NotificationsModule, PublicFormProtectionModule],
  controllers: [PublicController],
  providers: [PublicService, OptionalJwtAuthGuard, MutationOriginGuard],
})
export class PublicModule {}
