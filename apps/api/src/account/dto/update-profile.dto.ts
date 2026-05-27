import { Matches } from 'class-validator';

export class UpdateProfileDto {
  @Matches(/^(\+91)?[6-9]\d{9}$/, {
    message: 'Enter a valid Indian mobile number.',
  })
  phone!: string;
}
