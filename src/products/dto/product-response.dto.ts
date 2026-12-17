import { ApiProperty } from '@nestjs/swagger';

export class CategoryRefDto {
  @ApiProperty({ example: 1 }) id: number;
  @ApiProperty({ example: 'Clothing' }) name: string;
  @ApiProperty({ example: 'clothing' }) slug: string;
}

export class ProductResponseDto {
  @ApiProperty({ example: 7 }) id: number;
  @ApiProperty({ example: 'TSH-BLK-M' }) sku: string;
  @ApiProperty({ example: 'Black cotton T-shirt (M)' }) name: string;
  @ApiProperty({
    example: '100% cotton, regular fit',
    nullable: true,
    type: String,
  })
  description: string | null;
  @ApiProperty({ example: 45000 }) priceCents: number;
  @ApiProperty({ example: 25 }) stock: number;
  @ApiProperty({ type: [CategoryRefDto] }) categories: CategoryRefDto[];
  @ApiProperty({ example: '2026-12-17T09:00:00.000Z' }) createdAt: Date;
  @ApiProperty({ example: '2026-12-17T09:00:00.000Z' }) updatedAt: Date;
}

export class ProductPageDto {
  @ApiProperty({ type: [ProductResponseDto] }) items: ProductResponseDto[];
  @ApiProperty({ example: 1 }) page: number;
  @ApiProperty({ example: 20 }) limit: number;
  @ApiProperty({ example: 50 }) total: number;
  @ApiProperty({ example: true }) hasNext: boolean;
}
