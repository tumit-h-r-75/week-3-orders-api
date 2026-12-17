import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '../../generated/prisma/client.js';

export class OrderItemResponseDto {
  @ApiProperty({ example: 3 }) productId: number;
  @ApiProperty({ example: 'Black cotton T-shirt (M)' }) productName: string;
  @ApiProperty({ example: 2 }) quantity: number;
  @ApiProperty({
    example: 45000,
    description: 'Price when the order was placed',
  })
  unitPriceCents: number;
  @ApiProperty({ example: 90000 }) lineTotalCents: number;
}

export class OrderResponseDto {
  @ApiProperty({ example: 1001 }) id: number;
  @ApiProperty({ example: 5 }) customerId: number;
  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  status: OrderStatus;
  @ApiProperty({ example: 137000 }) totalCents: number;
  @ApiProperty({ type: [OrderItemResponseDto] }) items: OrderItemResponseDto[];
  @ApiProperty({ example: '2026-12-17T09:30:00.000Z' }) createdAt: Date;
  @ApiProperty({ example: '2026-12-17T09:30:00.000Z' }) updatedAt: Date;
}

export class CustomerRefDto {
  @ApiProperty({ example: 5 }) id: number;
  @ApiProperty({ example: 'Rahim Uddin' }) name: string;
}

export class OrderSummaryDto {
  @ApiProperty({ example: 1001 }) id: number;
  @ApiProperty({ type: CustomerRefDto }) customer: CustomerRefDto;
  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PAID })
  status: OrderStatus;
  @ApiProperty({ example: 137000 }) totalCents: number;
  @ApiProperty({ example: 2 }) itemCount: number;
  @ApiProperty({ example: '2026-12-17T09:30:00.000Z' }) createdAt: Date;
}

export class OrderPageDto {
  @ApiProperty({ type: [OrderSummaryDto] }) items: OrderSummaryDto[];
  @ApiProperty({ example: 2, description: 'offset mode' }) page?: number;
  @ApiProperty({ example: 20 }) limit: number;
  @ApiProperty({ example: 1000, description: 'offset mode' }) total?: number;
  @ApiProperty({ example: true, description: 'offset mode' }) hasNext?: boolean;
  @ApiProperty({
    example: 4501,
    nullable: true,
    type: Number,
    description:
      'cursor mode: pass this as ?cursor= to get the next page, null on the last page',
  })
  nextCursor?: number | null;
}
