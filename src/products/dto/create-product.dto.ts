import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { OptionalNotNull } from '../../common/optional.js';

export class CreateProductDto {
  @ApiProperty({
    example: 'TSH-BLK-M',
    description: 'Unique stock keeping unit',
  })
  @IsString()
  @Matches(/^[A-Z0-9-]{3,32}$/, {
    message: 'sku must be 3-32 characters: A-Z, 0-9 or -',
  })
  sku: string;

  @ApiProperty({ example: 'Black cotton T-shirt (M)' })
  @IsString()
  @Length(2, 120)
  name: string;

  @ApiPropertyOptional({
    example: '100% cotton, regular fit',
    nullable: true,
    type: String,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiProperty({ example: 45000, description: 'Price in cents (450.00)' })
  @IsInt()
  @Min(1)
  priceCents: number;

  @ApiProperty({ example: 25 })
  @IsInt()
  @Min(0)
  stock: number;

  @ApiPropertyOptional({ example: [1, 3], type: [Number] })
  @OptionalNotNull()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  categoryIds?: number[];
}
