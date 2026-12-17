import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PageQueryDto } from '../../common/pagination.js';

export class ListProductsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ example: 'clothing', description: 'Category slug' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  category?: string;

  @ApiPropertyOptional({ example: 'shirt', description: 'Search in the name' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  search?: string;
}
