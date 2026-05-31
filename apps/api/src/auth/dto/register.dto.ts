import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  MaxLength,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class RegistrationAddressDto {
  @IsString()
  @MinLength(2)
  label!: string;

  @IsString()
  @MinLength(2)
  contactName!: string;

  @IsString()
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
}

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
    message:
      'Password must include uppercase, lowercase, number, and special character.',
  })
  password!: string;

  @IsString()
  confirmPassword!: string;

  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsString()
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

  @IsOptional()
  @IsString()
  panNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstileToken?: string;

  @ValidateNested()
  @Type(() => RegistrationAddressDto)
  billingAddress!: RegistrationAddressDto;

  @IsBoolean()
  sameAsBilling!: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => RegistrationAddressDto)
  shippingAddress?: RegistrationAddressDto;
}
