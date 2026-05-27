import { Module } from '@nestjs/common';
import { PublicFormProtectionService } from './public-form-protection.service';

@Module({
  providers: [PublicFormProtectionService],
  exports: [PublicFormProtectionService],
})
export class PublicFormProtectionModule {}
