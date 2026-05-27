import { IsOptional, IsString } from 'class-validator';

export class AccountInquiryDto {
  @IsString()
  subject!: string;

  @IsOptional()
  @IsString()
  quantity?: string;

  @IsOptional()
  @IsString()
  message?: string;
}
