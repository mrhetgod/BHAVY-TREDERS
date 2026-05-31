import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @Matches(/^(\+91)?[6-9]\d{9}$/, {
    message: 'Enter a valid Indian mobile number.',
  })
  mobile!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  passkey?: string;
}
