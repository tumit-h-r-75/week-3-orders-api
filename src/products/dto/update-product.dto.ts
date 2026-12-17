import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  Min,
} from 'class-validator';
import { OptionalNotNull } from '../../common/optional.js';

/** PATCH body: send only the fields you want to change. */
export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'Black cotton T-shirt (M) v2' })
  @OptionalNotNull()
  @IsString()
  @Length(2, 120)
  name?: string;

  @ApiPropertyOptional({
    example: 'Now with a pocket',
    nullable: true,
    type: String,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @ApiPropertyOptional({ example: 49000 })
  @OptionalNotNull()
  @IsInt()
  @Min(1)
  priceCents?: number;

  @ApiPropertyOptional({ example: 40 })
  @OptionalNotNull()
  @IsInt()
  @Min(0)
  stock?: number;
}
