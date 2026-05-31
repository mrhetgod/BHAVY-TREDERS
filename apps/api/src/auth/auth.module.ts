import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { MutationOriginGuard } from '../common/guards/mutation-origin.guard';
import { PublicFormProtectionModule } from '../common/security/public-form-protection.module';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    PublicFormProtectionModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_ACCESS_SECRET'),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, MutationOriginGuard],
  exports: [AuthService, PassportModule, JwtModule],
})
export class AuthModule {}
