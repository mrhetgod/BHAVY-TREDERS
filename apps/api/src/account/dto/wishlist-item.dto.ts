import { IsString } from 'class-validator';

export class WishlistItemDto {
  @IsString()
  productSlug!: string;
}
