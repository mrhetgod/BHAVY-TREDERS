import {
  IsEmail,
  IsEnum,
  MaxLength,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { LeadType } from '@prisma/client';

export class CreateLeadDto {
  @IsEnum(LeadType)
  type!: LeadType;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @MinLength(2)
  companyName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(10)
  phone!: string;

  @IsString()
  @MinLength(2)
  industry!: string;

  @IsString()
  @MinLength(20)
  message!: string;

  @IsOptional()
  @IsString()
  gstNumber?: string;

  @IsOptional()
  @IsString()
  quantityHint?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  context?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  sourcePage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstileToken?: string;
}
