import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ForgotPasswordDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Matches(/^(\+91)?[6-9]\d{9}$/, {
    message: 'Enter a valid Indian mobile number.',
  })
  mobile!: string;

  @IsString()
  @MinLength(8)
  passkey!: string;

  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/, {
    message:
      'Password must include uppercase, lowercase, number, and special character.',
  })
  newPassword!: string;

  @IsString()
  confirmNewPassword!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstileToken?: string;
}

export class PasskeyResetRequestDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Matches(/^(\+91)?[6-9]\d{9}$/, {
    message: 'Enter a valid Indian mobile number.',
  })
  mobile!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstileToken?: string;
}
