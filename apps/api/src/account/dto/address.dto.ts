import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { AddressType } from '@prisma/client';

export class AddressDto {
  @IsString()
  @MinLength(2)
  label!: string;

  @IsString()
  @MinLength(2)
  contactName!: string;

  @Matches(/^(\+91)?[6-9]\d{9}$/, {
    message: 'Enter a valid Indian mobile number.',
  })
  phone!: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @Matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, {
    message: 'Enter a valid GSTIN.',
  })
  gstNumber?: string;

  @IsString()
  @MinLength(4)
  addressLine1!: string;

  @IsOptional()
  @IsString()
  addressLine2?: string;

  @IsOptional()
  @IsString()
  landmark?: string;

  @IsString()
  @MinLength(2)
  city!: string;

  @IsString()
  @MinLength(2)
  state!: string;

  @Matches(/^\d{6}$/, { message: 'Enter a valid six-digit pincode.' })
  postalCode!: string;

  @IsString()
  country!: string;

  @IsEnum(AddressType)
  type!: AddressType;

  @IsOptional()
  @IsBoolean()
  isDefaultBilling?: boolean;

  @IsOptional()
  @IsBoolean()
  isDefaultShipping?: boolean;
}

export class AddressDefaultDto {
  @IsBoolean()
  billing!: boolean;

  @IsBoolean()
  shipping!: boolean;
}
