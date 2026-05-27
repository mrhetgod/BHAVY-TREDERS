import { IsEmail, Matches } from 'class-validator';

export class VerifyEmailOtpDto {
  @IsEmail()
  email!: string;

  @Matches(/^\d{6}$/, { message: 'Enter the six-digit verification code.' })
  otp!: string;
}

export class ResendEmailOtpDto {
  @IsEmail()
  email!: string;
}
